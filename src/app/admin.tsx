import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ShieldAlert,
  Users,
  Briefcase,
  Calendar,
  Flag,
  CheckCircle,
  XCircle,
  Search,
  BarChart3,
} from 'lucide-react-native';

import { FixNearColors, MaxContentWidth } from '@/constants/theme';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/lib/supabase';

type AdminTab = 'overview' | 'customers' | 'providers' | 'bookings' | 'reports';

interface AdminStats {
  customers: number;
  providers: number;
  pendingVerifications: number;
  bookings: number;
}

interface AdminUserRow {
  id: string;
  first_name: string;
  last_name: string;
  email: string;
  account_type: string;
  is_verified?: boolean;
  is_suspended?: boolean;
}

interface AdminReportRow {
  id: string;
  reason: string;
  target_type: string;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
}

export default function AdminDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { profile, isConfigured, isLoading: authLoading } = useAuth();

  const isAuthorizedAdmin = profile?.account_type === 'Administrator';

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState<AdminStats>({
    customers: 0,
    providers: 0,
    pendingVerifications: 0,
    bookings: 0,
  });
  const [usersList, setUsersList] = useState<AdminUserRow[]>([]);
  const [reports, setReports] = useState<AdminReportRow[]>([
    {
      id: 'rep-demo-1',
      reason: 'Unverified pricing discrepancy reported on listing',
      target_type: 'service',
      status: 'open',
      created_at: '2026-11-25',
    },
  ]);

  useEffect(() => {
    if (!isAuthorizedAdmin || !isConfigured) return;
    let cancelled = false;

    const run = async () => {
      try {
        const [profilesRes, pendingRes, bookingsRes] = await Promise.all([
          supabase
            .from('profiles')
            .select('id, first_name, last_name, email, account_type, is_verified, is_suspended')
            .limit(100),
          supabase
            .from('provider_details')
            .select('id', { count: 'exact', head: true })
            .eq('approval_status', 'pending'),
          supabase.from('bookings').select('id', { count: 'exact', head: true }),
        ]);

        if (cancelled) return;
        const rows = (profilesRes.data || []) as AdminUserRow[];
        setUsersList(rows);
        setStats({
          customers: rows.filter((r) => r.account_type === 'Customer').length,
          providers: rows.filter((r) => r.account_type === 'Service Provider').length,
          pendingVerifications: pendingRes.count ?? 0,
          bookings: bookingsRes.count ?? 0,
        });
      } catch (err) {
        console.warn('[FixNear Admin] Failed loading admin metrics:', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    run();
    return () => {
      cancelled = true;
    };
  }, [isAuthorizedAdmin, isConfigured]);

  const handleVerifyProvider = async (userId: string, approve: boolean) => {
    if (!isAuthorizedAdmin) return;
    if (isConfigured) {
      const { error } = await supabase
        .from('provider_details')
        .update({ approval_status: approve ? 'approved' : 'rejected' })
        .eq('user_id', userId);

      if (error) {
        Alert.alert('Action Failed', error.message);
        return;
      }
      await supabase
        .from('profiles')
        .update({ is_verified: approve })
        .eq('id', userId);
    }
    setUsersList((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, is_verified: approve } : u))
    );
    Alert.alert(approve ? 'Provider Approved' : 'Provider Rejected', 'Verification status updated.');
  };

  const handleToggleSuspend = async (userRow: AdminUserRow) => {
    if (!isAuthorizedAdmin) return;
    const nextSuspended = !userRow.is_suspended;
    if (isConfigured) {
      const { error } = await supabase
        .from('profiles')
        .update({ is_suspended: nextSuspended })
        .eq('id', userRow.id);
      if (error) {
        Alert.alert('Action Failed', error.message);
        return;
      }
    }
    setUsersList((prev) =>
      prev.map((u) => (u.id === userRow.id ? { ...u, is_suspended: nextSuspended } : u))
    );
  };

  const handleResolveReport = (reportId: string) => {
    setReports((prev) =>
      prev.map((r) => (r.id === reportId ? { ...r, status: 'resolved' } : r))
    );
  };

  if (authLoading) {
    return (
      <View style={[styles.screen, styles.centered]}>
        <ActivityIndicator size="large" color={FixNearColors.primary} />
      </View>
    );
  }

  // Strict authorization gate — never allow unauthorized access
  if (!isAuthorizedAdmin) {
    return (
      <View style={[styles.screen, styles.centered, { paddingTop: insets.top }]}>
        <View style={styles.deniedCard}>
          <ShieldAlert size={48} color="#DC2626" strokeWidth={2} />
          <Text style={styles.deniedTitle}>Administrator Access Required</Text>
          <Text style={styles.deniedSub}>
            This route is restricted to authorized FixNear administrators. Ordinary customer and
            service provider accounts cannot access administrative controls.
          </Text>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            style={styles.deniedBtn}
          >
            <Text style={styles.deniedBtnText}>Return to App</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const filteredCustomers = usersList.filter(
    (u) =>
      u.account_type === 'Customer' &&
      `${u.first_name} ${u.last_name} ${u.email}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  const filteredProviders = usersList.filter(
    (u) =>
      u.account_type === 'Service Provider' &&
      `${u.first_name} ${u.last_name} ${u.email}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase())
  );

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerInner}>
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/profile'))}
            style={styles.backBtn}
          >
            <ArrowLeft size={20} color={FixNearColors.darkNavy} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.headerTitle}>FixNear Admin Console</Text>
            <Text style={styles.headerSub}>Platform governance, verification & moderation</Text>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {(
            [
              { key: 'overview', label: 'Overview', icon: BarChart3 },
              { key: 'customers', label: 'Customers', icon: Users },
              { key: 'providers', label: 'Professionals', icon: Briefcase },
              { key: 'bookings', label: 'Bookings', icon: Calendar },
              { key: 'reports', label: 'Reports', icon: Flag },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[styles.tabPill, active && styles.tabPillActive]}
              >
                <Icon
                  size={15}
                  color={active ? FixNearColors.white : FixNearColors.secondaryText}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 32 }]}
      >
        <View style={styles.centerWrapper}>
          {isLoading && <ActivityIndicator color={FixNearColors.primary} />}

          {activeTab === 'overview' && (
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.customers}</Text>
                <Text style={styles.statLabel}>Total Customers</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statValue}>{stats.providers}</Text>
                <Text style={styles.statLabel}>Service Providers</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statValue, { color: '#D97706' }]}>
                  {stats.pendingVerifications}
                </Text>
                <Text style={styles.statLabel}>Pending Verifications</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={[styles.statValue, { color: FixNearColors.primary }]}>
                  {stats.bookings}
                </Text>
                <Text style={styles.statLabel}>Total Bookings</Text>
              </View>
            </View>
          )}

          {(activeTab === 'customers' || activeTab === 'providers') && (
            <View style={styles.searchBox}>
              <Search size={17} color={FixNearColors.secondaryText} />
              <TextInput
                style={styles.searchInput}
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search by name or email..."
                placeholderTextColor={FixNearColors.secondaryText}
              />
            </View>
          )}

          {activeTab === 'customers' &&
            (filteredCustomers.length === 0 ? (
              <Text style={styles.emptyText}>No customers loaded from database.</Text>
            ) : (
              filteredCustomers.map((c) => (
                <View key={c.id} style={styles.rowCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName}>
                      {c.first_name} {c.last_name}
                    </Text>
                    <Text style={styles.rowSub}>{c.email}</Text>
                  </View>
                  <Pressable
                    onPress={() => handleToggleSuspend(c)}
                    style={[styles.actionBtn, c.is_suspended && styles.actionBtnRestore]}
                  >
                    <Text style={styles.actionBtnText}>
                      {c.is_suspended ? 'Reactivate' : 'Suspend'}
                    </Text>
                  </Pressable>
                </View>
              ))
            ))}

          {activeTab === 'providers' &&
            (filteredProviders.length === 0 ? (
              <Text style={styles.emptyText}>No service providers loaded from database.</Text>
            ) : (
              filteredProviders.map((p) => (
                <View key={p.id} style={styles.rowCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.rowName}>
                      {p.first_name} {p.last_name} {p.is_verified ? '✓' : ''}
                    </Text>
                    <Text style={styles.rowSub}>{p.email}</Text>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Pressable
                      onPress={() => handleVerifyProvider(p.id, true)}
                      style={styles.approveBtn}
                    >
                      <CheckCircle size={15} color="#FFFFFF" />
                    </Pressable>
                    <Pressable
                      onPress={() => handleVerifyProvider(p.id, false)}
                      style={styles.rejectBtn}
                    >
                      <XCircle size={15} color="#FFFFFF" />
                    </Pressable>
                  </View>
                </View>
              ))
            ))}

          {activeTab === 'bookings' && (
            <View style={styles.rowCard}>
              <Text style={styles.rowSub}>
                Total tracked platform bookings: {stats.bookings}. Connect live Supabase credentials
                to inspect individual booking records.
              </Text>
            </View>
          )}

          {activeTab === 'reports' &&
            reports.map((rep) => (
              <View key={rep.id} style={styles.rowCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.rowName}>
                    [{rep.target_type.toUpperCase()}] {rep.status.toUpperCase()}
                  </Text>
                  <Text style={styles.rowSub}>{rep.reason}</Text>
                </View>
                {rep.status === 'open' && (
                  <Pressable
                    onPress={() => handleResolveReport(rep.id)}
                    style={styles.approveBtn}
                  >
                    <Text style={styles.actionBtnText}>Resolve</Text>
                  </Pressable>
                )}
              </View>
            ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: FixNearColors.background,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  deniedCard: {
    maxWidth: 420,
    width: '100%',
    backgroundColor: FixNearColors.white,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  deniedTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
    textAlign: 'center',
  },
  deniedSub: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    lineHeight: 19,
  },
  deniedBtn: {
    backgroundColor: FixNearColors.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 10,
    marginTop: 6,
  },
  deniedBtnText: {
    color: FixNearColors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  header: {
    backgroundColor: FixNearColors.white,
    borderBottomWidth: 1,
    borderBottomColor: FixNearColors.border,
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    maxWidth: MaxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: FixNearColors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: FixNearColors.darkNavy,
  },
  headerSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
  },
  tabsRow: {
    gap: 8,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  tabPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: FixNearColors.background,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  tabPillActive: {
    backgroundColor: FixNearColors.primary,
    borderColor: FixNearColors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: FixNearColors.secondaryText,
  },
  tabTextActive: {
    color: FixNearColors.white,
    fontWeight: '700',
  },
  content: {
    padding: 16,
    alignItems: 'center',
  },
  centerWrapper: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: 14,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  statCard: {
    width: '48%',
    backgroundColor: FixNearColors.white,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    gap: 4,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '900',
    color: FixNearColors.darkNavy,
  },
  statLabel: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: FixNearColors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: FixNearColors.border,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: FixNearColors.darkNavy,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: FixNearColors.white,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: FixNearColors.border,
  },
  rowName: {
    fontSize: 14,
    fontWeight: '700',
    color: FixNearColors.darkNavy,
  },
  rowSub: {
    fontSize: 12,
    color: FixNearColors.secondaryText,
    marginTop: 2,
  },
  actionBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  actionBtnRestore: {
    backgroundColor: FixNearColors.successGreen,
  },
  actionBtnText: {
    color: FixNearColors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  approveBtn: {
    backgroundColor: FixNearColors.successGreen,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  rejectBtn: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 8,
  },
  emptyText: {
    fontSize: 13,
    color: FixNearColors.secondaryText,
    textAlign: 'center',
    paddingVertical: 20,
  },
});
