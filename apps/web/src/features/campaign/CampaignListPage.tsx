import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@pokeroledex/i18n';
import { Modal, PixelButton, PixelWindow, Spinner, useToast } from '@pokeroledex/ui';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useAuth } from '../auth/AuthProvider';
import { createCampaign, joinCampaignByCode, listMyCampaigns } from './api';

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '10px 12px',
  border: '3px solid var(--color-ink)',
  fontFamily: 'var(--font-body)',
  fontSize: 14,
  marginTop: 6,
};

export function CampaignListPage() {
  const { t } = useTranslation('campaign');
  const { t: tc } = useTranslation('common');
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuth();
  const qc = useQueryClient();

  const [modal, setModal] = useState<'create' | 'join' | null>(null);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  const campaignsQuery = useQuery({
    queryKey: ['campaigns'],
    queryFn: listMyCampaigns,
    enabled: isSupabaseConfigured,
  });

  const createMut = useMutation({
    mutationFn: () => createCampaign(name.trim()),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      setModal(null);
      setName('');
      navigate(`/campaign/${c.id}`);
    },
    onError: () => toast.notify(tc('error'), 'error'),
  });

  const joinMut = useMutation({
    mutationFn: () => joinCampaignByCode(code),
    onSuccess: (c) => {
      qc.invalidateQueries({ queryKey: ['campaigns'] });
      setModal(null);
      setCode('');
      navigate(`/campaign/${c.id}`);
    },
    onError: () => toast.notify(t('enterCode'), 'error'),
  });

  if (!isSupabaseConfigured) {
    return (
      <div style={{ display: 'grid', placeItems: 'center', padding: 24, flex: 1 }}>
        <PixelWindow title={t('title')}>
          <p style={{ maxWidth: 360 }}>
            {tc('error')} — Supabase non configurato. Configura VITE_SUPABASE_URL e
            VITE_SUPABASE_ANON_KEY.
          </p>
        </PixelWindow>
      </div>
    );
  }

  const campaigns = campaignsQuery.data ?? [];

  return (
    <div style={{ padding: 24, maxWidth: 880, margin: '0 auto', width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ fontFamily: 'var(--font-pixel)', fontSize: 16, color: '#fff' }}>
          {t('myCampaigns')}
        </h1>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
          <PixelButton variant="pokemon" onClick={() => setModal('create')}>
            {t('createCampaign')}
          </PixelButton>
          <PixelButton variant="bag" onClick={() => setModal('join')}>
            {t('joinCampaign')}
          </PixelButton>
        </div>
      </div>

      {campaignsQuery.isLoading ? (
        <Spinner size={28} />
      ) : campaigns.length === 0 ? (
        <PixelWindow title={t('title')}>
          <p style={{ color: '#555' }}>{t('noCampaigns')}</p>
        </PixelWindow>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
            gap: 16,
          }}
        >
          {campaigns.map((c) => {
            const isGm = c.gm_id === user?.id;
            return (
              <PixelWindow key={c.id} title={c.name}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-pixel)',
                      fontSize: 8,
                      color: isGm ? 'var(--color-fight-red)' : 'var(--color-menu-blue)',
                    }}
                  >
                    {isGm ? t('roleGm') : t('rolePlayer')}
                  </span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12 }}>
                    {t('inviteCode')}: <strong>{c.invite_code}</strong>
                  </span>
                  <PixelButton variant="pokemon" onClick={() => navigate(`/campaign/${c.id}`)}>
                    {t('open')}
                  </PixelButton>
                </div>
              </PixelWindow>
            );
          })}
        </div>
      )}

      <Modal open={modal === 'create'} title={t('createCampaign')} onClose={() => setModal(null)}>
        <label style={{ fontSize: 13, fontWeight: 600 }}>
          {t('campaignName')}
          <input
            style={inputStyle}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoFocus
          />
        </label>
        <PixelButton
          variant="pokemon"
          onClick={() => createMut.mutate()}
          disabled={!name.trim() || createMut.isPending}
          style={{ marginTop: 16, width: '100%' }}
        >
          {tc('create')}
        </PixelButton>
      </Modal>

      <Modal open={modal === 'join'} title={t('joinCampaign')} onClose={() => setModal(null)}>
        <label style={{ fontSize: 13, fontWeight: 600 }}>
          {t('inviteCode')}
          <input
            style={inputStyle}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t('enterCode')}
            autoFocus
          />
        </label>
        <PixelButton
          variant="bag"
          onClick={() => joinMut.mutate()}
          disabled={!code.trim() || joinMut.isPending}
          style={{ marginTop: 16, width: '100%' }}
        >
          {tc('join')}
        </PixelButton>
      </Modal>
    </div>
  );
}
