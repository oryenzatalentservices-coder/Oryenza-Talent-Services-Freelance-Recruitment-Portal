import React, { createContext, useContext, useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { api } from '../services/api';
import { useAuth } from './AuthContext';
import {
  INITIAL_JOBS,
  INITIAL_LEADS,
  INITIAL_EPI_LEADERBOARD,
  INITIAL_TRANSACTIONS,
  getStoredData,
  setStoredData
} from '../data/mockData';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState(() => getStoredData('jobs', INITIAL_JOBS));
  // Strict per-worker isolation: NEVER initialize candidates or applications from shared seed data or unscoped localStorage
  const [candidates, setCandidates] = useState([]);
  const [applications, setApplications] = useState([]);
  const [leads, setLeads] = useState(() => getStoredData('leads', INITIAL_LEADS));
  const [leaderboard, setLeaderboard] = useState(() => getStoredData('leaderboard', INITIAL_EPI_LEADERBOARD));
  const [transactions, setTransactions] = useState(() => getStoredData('transactions', INITIAL_TRANSACTIONS));
  const [walletBalance, setWalletBalance] = useState(() => getStoredData('wallet_balance', 84500));
  const [toasts, setToasts] = useState([]);

  // Clear legacy unscoped caches on boot
  useEffect(() => {
    try {
      localStorage.removeItem('oryenza_data_applications');
      localStorage.removeItem('oryenza_data_candidates');
    } catch {}
  }, []);

  // Sync non-private reference state to local storage
  useEffect(() => { setStoredData('jobs', jobs); }, [jobs]);
  useEffect(() => { setStoredData('leads', leads); }, [leads]);
  useEffect(() => { setStoredData('leaderboard', leaderboard); }, [leaderboard]);
  useEffect(() => { setStoredData('transactions', transactions); }, [transactions]);
  useEffect(() => { setStoredData('wallet_balance', walletBalance); }, [walletBalance]);

  const refreshCandidates = async () => {
    const token = localStorage.getItem('oryenza_auth_token');
    if (!token) {
      setCandidates([]);
      return;
    }
    try {
      const res = await api.getCandidates();
      if (res.success && Array.isArray(res.candidates)) {
        setCandidates(res.candidates);
      }
    } catch (err) {
      console.warn('Could not refresh candidates:', err.message);
      setCandidates([]);
    }
  };

  const refreshApplications = async () => {
    const token = localStorage.getItem('oryenza_auth_token');
    if (!token) {
      setApplications([]);
      return;
    }
    try {
      const res = await api.getApplications();
      if (res.success && Array.isArray(res.applications)) {
        setApplications(res.applications);
      }
    } catch (err) {
      console.warn('Could not refresh applications:', err.message);
      setApplications([]);
    }
  };

  // Load/reload backend data whenever the signed-in worker changes (login, logout, account switch)
  useEffect(() => {
    let cancelled = false;
    async function loadBackendData() {
      const hasPartnerToken = Boolean(localStorage.getItem('oryenza_auth_token'));
      if (!user || !hasPartnerToken) {
        if (!cancelled) {
          setApplications([]);
          setCandidates([]);
        }
      }

      try {
        const requests = [
          api.getJobs(),
          hasPartnerToken && user ? api.getCandidates() : Promise.resolve({ success: true, candidates: [] }),
          hasPartnerToken && user ? api.getApplications() : Promise.resolve({ success: true, applications: [] }),
          api.getLeads(),
          api.getMoneySummary()
        ];
        const [jobsRes, candsRes, appsRes, leadsRes, moneyRes] = await Promise.allSettled(requests);
        if (cancelled) return;

        if (jobsRes.status === 'fulfilled' && jobsRes.value.jobs?.length > 0) {
          setJobs(jobsRes.value.jobs);
        }
        if (candsRes.status === 'fulfilled' && Array.isArray(candsRes.value.candidates)) {
          setCandidates(candsRes.value.candidates);
        } else if (!hasPartnerToken || !user) {
          setCandidates([]);
        }
        if (appsRes.status === 'fulfilled' && Array.isArray(appsRes.value.applications)) {
          setApplications(appsRes.value.applications);
        } else if (!hasPartnerToken || !user) {
          setApplications([]);
        }
        if (leadsRes.status === 'fulfilled' && leadsRes.value.leads?.length > 0) {
          setLeads(leadsRes.value.leads);
        }
        if (moneyRes.status === 'fulfilled' && moneyRes.value.walletBalance !== undefined) {
          setWalletBalance(moneyRes.value.walletBalance);
          if (moneyRes.value.leaderboard?.length > 0) setLeaderboard(moneyRes.value.leaderboard);
          if (moneyRes.value.transactions?.length > 0) setTransactions(moneyRes.value.transactions);
        }
      } catch (err) {
        console.warn("Backend sync running with persistent storage:", err.message);
      }
    }

    loadBackendData();
    return () => { cancelled = true; };
  }, [user?.id]);

  const addToast = (message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  // Add Candidate Application
  const submitCandidate = async (candidateData) => {
    let createdApp = null;
    try {
      const res = await api.submitCandidate(candidateData);
      if (res.success && res.application) {
        createdApp = res.application;
      }
    } catch (e) {
      console.warn("Saving candidate application locally:", e.message);
    }

    if (!createdApp) {
      createdApp = {
        id: Date.now(),
        appliedDate: new Date().toISOString().split('T')[0],
        stage: 'Recruiter Screening',
        round: 'Initial Review',
        tatDays: 1,
        appliedBy: user?.name || 'Employee',
        appliedByYou: true,
        submittedByUserId: user?.id ? String(user.id) : '',
        submittedByEmail: user?.email || '',
        submittedByName: user?.name || '',
        epiStatus: 'Eligible for ₹1,000 on R1',
        ...candidateData
      };
    }

    setApplications(prev => [createdApp, ...prev]);
    refreshCandidates();
    addToast(`Candidate ${candidateData.candidateName} submitted successfully for ${candidateData.jobTitle}!`, 'success');
    return createdApp;
  };

  // Re-submit an Oryenza-rejected application for Oryenza Screening
  const reviewAgainApplication = async (appId, formData) => {
    const res = await api.reviewAgainApplication(appId, formData);
    if (res.success && res.application) {
      setApplications(prev => prev.map(a => (String(a.id) === String(appId) ? res.application : a)));
      refreshCandidates();
      addToast(res.message || 'Application re-submitted for Oryenza Screening!', 'success');
      return res.application;
    }
    throw new Error(res.error || 'Could not re-submit application.');
  };

  // Update Application Stage
  const updateApplicationStage = async (appId, newStage, newRound) => {
    try {
      const res = await api.updateApplicationStage(appId, newStage, newRound);
      if (res.success) {
        if (res.bonusCredited > 0) {
          setWalletBalance(res.walletBalance);
          if (newStage === 'Joined') {
            confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
            addToast(`🎉 Closure Milestone! ₹3,50,000 credited to wallet!`, 'success');
          } else if (newStage === 'Interviewing') {
            addToast(`⚡ EPI Earned! ₹1,000 credited for R1 interview attendance!`, 'success');
          }
        }
      }
    } catch (e) {
      console.warn("Applying stage progression locally:", e.message);
    }

    setApplications(prev => prev.map(app => {
      if (app.id === appId) {
        if (newStage === 'Joined' && app.stage !== 'Joined') {
          confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
          const commissionAmount = 350000;
          setWalletBalance(b => b + commissionAmount);
          setTransactions(t => [
            {
              id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
              date: new Date().toISOString().split('T')[0],
              description: `Placement Closure Fee (${app.candidateName} - ${app.company})`,
              type: 'Closure Commission',
              amount: `+₹${commissionAmount.toLocaleString('en-IN')}`,
              status: 'Completed',
              reference: `HDFC-IMPS-${Math.floor(100000 + Math.random() * 900000)}`
            },
            ...t
          ]);
          addToast(`🎉 Closure Milestone! ₹3,50,000 credited to wallet for ${app.candidateName}!`, 'success');
        } else if (newStage === 'Interviewing' && app.stage !== 'Interviewing') {
          const epiBonus = 1000;
          setWalletBalance(b => b + epiBonus);
          setTransactions(t => [
            {
              id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
              date: new Date().toISOString().split('T')[0],
              description: `EPI Milestone (${app.candidateName} - R1 Interview Cleared)`,
              type: 'EPI Earnings',
              amount: `+₹${epiBonus.toLocaleString('en-IN')}`,
              status: 'Completed',
              reference: `HDFC-EPI-${Math.floor(100000 + Math.random() * 900000)}`
            },
            ...t
          ]);
          addToast(`⚡ EPI Earned! ₹1,000 credited for R1 interview attendance!`, 'success');
        }
        return {
          ...app,
          stage: newStage,
          round: newRound || app.round
        };
      }
      return app;
    }));
  };

  // Refer a Client Lead
  const referClientLead = async (leadData) => {
    let createdLead = null;
    try {
      const res = await api.createLead(leadData);
      if (res.success && res.lead) {
        createdLead = res.lead;
      }
    } catch (e) {
      console.warn("Saving client lead locally:", e.message);
    }

    if (!createdLead) {
      createdLead = {
        id: Date.now(),
        dateReferred: new Date().toISOString().split('T')[0],
        status: 'Lead Submitted (Under Review)',
        potentialCommission: '₹2,50,000 - ₹5,00,000',
        ...leadData
      };
    }

    setLeads(prev => [createdLead, ...prev]);
    addToast(`Client lead "${leadData.companyName}" registered! Account team assigned.`, 'success');
    return createdLead;
  };

  // Request Payout
  const requestPayout = async (amount) => {
    if (amount > walletBalance) {
      addToast('Insufficient wallet balance.', 'error');
      return false;
    }

    try {
      const res = await api.requestPayout(amount);
      if (res.success) {
        setWalletBalance(res.walletBalance);
        setTransactions(prev => [res.transaction, ...prev]);
        addToast(`Payout request for ₹${amount.toLocaleString('en-IN')} initiated via IMPS!`, 'success');
        return true;
      }
    } catch (e) {
      console.warn("Processing payout locally:", e.message);
    }

    setWalletBalance(prev => prev - amount);
    setTransactions(prev => [
      {
        id: `TXN-${Math.floor(1000 + Math.random() * 9000)}`,
        date: new Date().toISOString().split('T')[0],
        description: `Instant Payout Transfer to Verified Bank Account`,
        type: 'Bank Transfer',
        amount: `-₹${amount.toLocaleString('en-IN')}`,
        status: 'Processing',
        reference: `NEFT-REQ-${Math.floor(100000 + Math.random() * 900000)}`
      },
      ...prev
    ]);
    addToast(`Payout request for ₹${amount.toLocaleString('en-IN')} initiated via IMPS!`, 'success');
    return true;
  };

  return (
    <DataContext.Provider value={{
      jobs,
      candidates,
      setCandidates,
      refreshCandidates,
      refreshApplications,
      applications,
      leads,
      leaderboard,
      transactions,
      walletBalance,
      toasts,
      addToast,
      removeToast,
      submitCandidate,
      reviewAgainApplication,
      updateApplicationStage,
      referClientLead,
      requestPayout
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (!context) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
