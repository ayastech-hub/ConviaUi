import { useState, useEffect, useCallback } from 'react';
import {
  Send,
  RefreshCw,
  CheckCircle2,
  TrendingUp,
  Trophy,
  Handshake,
  Gem,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { ReferralModal } from '../../../shared/components/ReferralModal';
import type { RewardTask, Badge } from '../components/rewardsData';
import { PointsCard } from '../components/PointsCard';
import { OverviewTab, TasksTab, BadgesTab } from '../components/RewardsTabs';
import { useAuth } from '../../../shared/context/AuthContext';
import * as rewardsApi from '../../../shared/api/rewards';
import { ApiError } from '../../../shared/api/types';
import { PageTop } from '../../../shared/components/PageTop';
import { BackButton } from '../../../shared/components/BackButton';
import { PageHeader } from '../../../shared/components/PageHeader';
import { FilterChip } from '../../../shared/components/FilterChip';
import { useToast } from '../../../shared/context/ToastContext';
import { InlineAlert } from '../../../shared/components/InlineAlert';
import { AppButton } from '../../../shared/components/AppButton';

interface RewardsScreenProps {
  goBack: () => void;
}

const ICON_BY_TYPE: Record<string, LucideIcon> = {
  volume_usd: TrendingUp,
  trade_count: TrendingUp,
  trade: TrendingUp,
  referral: Send,
  social: RefreshCw,
  swap: RefreshCw,
  kyc: CheckCircle2,
};

export function RewardsScreen({ goBack }: RewardsScreenProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'tasks' | 'badges'>('tasks');
  const [showReferral, setShowReferral] = useState(false);
  const { userId } = useAuth();
  const [points, setPoints] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tasks, setTasks] = useState<RewardTask[]>([]);
  const [referralCode, setReferralCode] = useState('');
  const [referralShare, setReferralShare] = useState('');
  const [referredCount, setReferredCount] = useState<number | null>(null);
  const [verifiedCount, setVerifiedCount] = useState<number | null>(null);
  const [unverifiedCount, setUnverifiedCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(Boolean(userId));
  const [claimingId, setClaimingId] = useState<string | null>(null);
  const [badges, setBadges] = useState<Badge[]>([])

  const { success, error, warning, info } = useToast();
  const showToast = (msg: string, tone: 'success' | 'error' | 'warning' | 'info' = 'info') => {
    if (tone === 'success') success(msg);
    else if (tone === 'error') error(msg);
    else if (tone === 'warning') warning(msg);
    else info(msg);
  };

  const refresh = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const [profile, taskRes, badgeRes, codeRes, statsRes] = await Promise.all([
        rewardsApi.getRewardsProfile(userId),
        rewardsApi.listRewardTasks(userId),
        rewardsApi.listBadges(userId),
        rewardsApi.getReferralCode(userId),
        rewardsApi.getReferralStats(userId),
      ]);
      const rawPoints = profile.points ?? profile.balance ?? profile.xp;
      if (rawPoints == null || String(rawPoints).trim() === '' || !Number.isFinite(Number(rawPoints)) || Number(rawPoints) < 0) {
        throw new Error('The rewards service did not return a valid points balance.');
      }
      setPoints(Number(rawPoints));
      if (!taskRes || !Array.isArray(taskRes.tasks)) {
        throw new Error('The rewards service returned an unsupported task list.');
      }
      if (!badgeRes || !Array.isArray(badgeRes.badges)) {
        throw new Error('The rewards service returned an unsupported badge list.');
      }
      if (!codeRes || typeof codeRes.code !== 'string' || !codeRes.code.trim() || typeof codeRes.shareUrl !== 'string' || !codeRes.shareUrl.trim()) {
        throw new Error('Your referral code and share link are not available yet.');
      }
      if (taskRes.tasks.some((task) => !task.id || !task.title || !Number.isFinite(Number(task.points)) || Number(task.points) < 0 || !task.type)) {
        throw new Error('The rewards service returned incomplete task details.');
      }
      if (badgeRes.badges.some((badge) => !badge.key || !badge.name || !badge.description)) {
        throw new Error('The rewards service returned incomplete badge details.');
      }
      const live: RewardTask[] = taskRes.tasks.map((t) => {
        const canClaim = !!t.canClaim;
        return {
          id: t.id,
          label: t.title,
          points: t.points,
          done: !!t.claimed,
          completed: !!t.completedAt,
          canClaim,
          expired: !!t.expired || t.status === 'expired',
          status: t.status,
          icon: ICON_BY_TYPE[t.type] || TrendingUp,
        };
      });
      setTasks(live);
      {
        const iconFor = (key: string): LucideIcon => {
          if (key.includes('kyc')) return ShieldCheck;
          if (key.includes('referral')) return Handshake;
          if (key.includes('volume') || key.includes('trade') || key.includes('swap')) return TrendingUp;
          if (key.includes('deposit')) return Gem;
          return Trophy;
        };
        setBadges(
          badgeRes.badges.map((b) => ({
            name: b.name,
            desc: b.description,
            earned: !!b.earned,
            icon: iconFor(b.key),
          })),
        );
      }

      setReferralCode(codeRes.code);
      setReferralShare(codeRes.shareUrl);

      const stats = statsRes as {
        referralCount?: unknown;
        referredCount?: unknown;
        verifiedCount?: unknown;
        unverifiedCount?: unknown;
        count?: unknown;
      };
      const countOrUnavailable = (...values: unknown[]): number | null => {
        const value = values.find((item) => item !== undefined && item !== null && item !== '');
        if (value === undefined) return null;
        const count = Number(value);
        return Number.isFinite(count) && count >= 0 ? count : null;
      };
      setReferredCount(countOrUnavailable(stats?.referralCount, stats?.referredCount, stats?.count));
      setVerifiedCount(countOrUnavailable(stats?.verifiedCount));
      setUnverifiedCount(countOrUnavailable(stats?.unverifiedCount));
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Rewards could not be loaded. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const claimTask = async (id: string) => {
    if (!userId) {
      showToast('Sign in to claim', 'warning');
      return;
    }
    if (claimingId) return;
    const task = tasks.find((x) => x.id === id);
    if (task && !task.canClaim && !task.completed) {
      showToast('Finish the task before claiming', 'warning');
      return;
    }
    if (task?.expired) {
      showToast('Task expired — claim window closed', 'warning');
      return;
    }
    setClaimingId(id);
    try {
      const res = await rewardsApi.claimRewardTask(userId, id);
      if (!res || res.claimed !== true || !Number.isFinite(Number(res.points)) || Number(res.points) < 0) {
        throw new Error('The rewards service did not confirm this claim with a valid points amount.');
      }
      const awardedPoints = Number(res.points);
      setPoints((current) => current === null ? null : current + awardedPoints);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === id
            ? { ...t, done: true, canClaim: false, completed: true, status: 'claimed', expired: false }
            : t,
        ),
      );
      const usdtAmount = res.usdtCredited == null ? NaN : Number(res.usdtCredited);
      const usdt = Number.isFinite(usdtAmount) && usdtAmount > 0 ? ` · +${usdtAmount} USDT` : '';
      showToast(`Claimed +${awardedPoints} pts${usdt}`, 'success');
      void refresh();
    } catch (e) {
      const msg =
        e instanceof ApiError
          ? String(e.body?.message || e.message || 'Claim failed')
          : e instanceof Error
            ? e.message
            : 'Could not claim';
      showToast(msg, 'error');
    } finally {
      setClaimingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full relative" style={{ background: 'var(--background)' }}>
      <PageTop />
      <PageHeader
        title="Rewards"
        leading={<BackButton onClick={goBack} />}
        trailing={loading ? <span className="text-[11px] text-muted-foreground">Syncing…</span> : undefined}
        className="mb-1"
      />

      <PointsCard points={points} loading={loading && points === null} />
      <div className="px-5 mb-4">
        <InlineAlert tone="info">
          Daily login rewards are disabled. Only rewards from published tasks and eligible referrals are available.
        </InlineAlert>
      </div>

      <div className="px-5 mb-4">
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl"
          style={{ background: 'var(--muted)', border: '1px solid var(--border)' }}
        >
          {([
            { id: 'overview' as const, label: 'Overview' },
            { id: 'tasks' as const, label: 'Tasks' },
            { id: 'badges' as const, label: 'Badges' },
          ]).map((tab) => {
            const on = activeTab === tab.id;
            return (
              <FilterChip
                key={tab.id}
                selected={on}
                onClick={() => setActiveTab(tab.id)}
                className="h-10 flex-1 rounded-xl text-[13px] font-bold"
              >
                {tab.label}
              </FilterChip>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-24">
        {loadError && (
          <InlineAlert
            tone="error"
            title="Rewards unavailable"
            action={
              <AppButton type="button" variant="secondary" size="sm" onClick={() => void refresh()} loading={loading}>
                Retry
              </AppButton>
            }
          >
            {loadError}
          </InlineAlert>
        )}
        {!loadError && points !== null && activeTab === 'overview' && (
          <OverviewTab
            points={points ?? 0}
            referredCount={referredCount}
            verifiedCount={verifiedCount}
            unverifiedCount={unverifiedCount}
            onInvite={() => setShowReferral(true)}
            onGoToTasks={() => setActiveTab('tasks')}
          />
        )}
        {!loadError && activeTab === 'tasks' && (
          <TasksTab tasks={tasks} onClaim={(id) => void claimTask(id)} claimingId={claimingId} loading={loading} />
        )}
        {!loadError && activeTab === 'badges' && <BadgesTab badges={badges} loading={loading} />}
        {!userId && (
          <p className="text-center text-sm mt-6" style={{ color: 'var(--muted-foreground)' }}>
            Sign in to load rewards and referral code.
          </p>
        )}
      </div>

      <ReferralModal
        open={showReferral}
        onClose={() => setShowReferral(false)}
        code={referralCode || '—'}
        shareUrl={referralShare}
        reward="Invite friends"
      />
    </div>
  );
}
