'use client';

import { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import api from '@/lib/api';
import { AlertTriangle, Clock, Flame, Gift, X } from 'lucide-react';

interface TrialStatus {
  has_trial: boolean;
  is_active: boolean;
  days_remaining: number;
  days_used: number;
  expired: boolean;
  warning_message: string;
  warning_type: string;
  urgency: string;
  percent_used: number;
}

export default function TrialWarning() {
  const pathname = usePathname();
  const [status, setStatus] = useState<TrialStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  // NÃO MOSTRAR NO ADMIN
  if (pathname?.startsWith('/admin')) {
    return null;
  }

  useEffect(() => {
    loadTrialStatus();
  }, []);

  const loadTrialStatus = async () => {
    try {
      const token = localStorage.getItem('userToken') || 
                    localStorage.getItem('adminToken') || 
                    localStorage.getItem('token');
      
      if (!token) {
        setLoading(false);
        return;
      }

      const response = await api.get('/api/trial/status', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.data.success) {
        // VERIFICAR SE É ACOMPANHANTE PELO STATUS DO TRIAL
        // Se não tem trial, não é acompanhante
        if (response.data.has_trial === false) {
          setLoading(false);
          return;
        }
        setStatus(response.data);
      }
    } catch (error) {
      console.error('Erro ao carregar trial:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return null;
  }

  if (!status || !status.has_trial || dismissed) {
    return null;
  }

  if (status.days_remaining > 10 && !status.expired) {
    return null;
  }

  const colors = {
    critical: 'bg-red-50 border-red-500 text-red-700',
    high: 'bg-orange-50 border-orange-500 text-orange-700',
    medium: 'bg-yellow-50 border-yellow-500 text-yellow-700',
    low: 'bg-blue-50 border-blue-500 text-blue-700'
  };

  const icons = {
    critical: Flame,
    high: AlertTriangle,
    medium: Clock,
    low: Gift
  };

  const Icon = icons[status.urgency as keyof typeof icons] || Gift;
  const colorClass = colors[status.urgency as keyof typeof colors] || colors.low;

  const handleDismiss = () => {
    setDismissed(true);
  };

  const progressPercentage = Math.min(100, status.percent_used || 0);
  const isExpired = status.expired || status.days_remaining <= 0;

  return (
    <div className={`border-l-4 rounded-lg shadow-sm ${colorClass}`}>
      <div className="flex items-start justify-between p-3">
        <div className="flex items-start flex-1">
          <div className="flex-shrink-0">
            <Icon className="w-5 h-5 mt-0.5" />
          </div>
          <div className="ml-3 flex-1">
            <p className="text-sm font-semibold">
              {isExpired ? (
                '❌ Período de Teste Expirado!'
              ) : (
                `📢 Seu trial expira em ${status.days_remaining} dias`
              )}
            </p>
            <p className="text-sm mt-1">
              {status.warning_message || 
                `Seu período de teste de 30 dias termina em ${status.days_remaining} dias. Renove agora.`}
            </p>
            
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-600 mb-1">
                <span>{status.days_used} dias usados</span>
                <span>{status.days_remaining} dias restantes</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-500 ${
                    isExpired ? 'bg-red-500' :
                    progressPercentage > 80 ? 'bg-orange-500' :
                    progressPercentage > 60 ? 'bg-yellow-500' :
                    'bg-blue-500'
                  }`}
                  style={{ width: `${Math.min(100, progressPercentage)}%` }}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {isExpired ? (
                <button
                  onClick={() => window.location.href = '/checkout'}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition-colors"
                >
                  🔄 Renovar Agora
                </button>
              ) : (
                <button
                  onClick={() => window.location.href = '/checkout'}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors"
                >
                  🚀 Renovar Plano
                </button>
              )}
              <button
                onClick={handleDismiss}
                className="px-3 py-2 bg-gray-100 text-gray-600 rounded-lg hover:bg-gray-200 text-sm transition-colors"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}