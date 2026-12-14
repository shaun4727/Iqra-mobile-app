import { Tabs, usePathname, useRouter, type Href } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { FloatingMenuTrigger } from '../../components/navigation/FloatingMenuTrigger';
import {
  ModuleDialogModal,
  type NavEntry,
} from '../../components/navigation/ModuleDialogModal';
import { useAuthStore } from '../../store/auth.store';
import { colors } from '../../theme/tokens';

export default function AppTabsLayout() {
  const router = useRouter();
  const pathname = usePathname();

  const user = useAuthStore((s) => s.user);
  const hasPerm = useAuthStore((s) => s.hasTeacherPermission);

  const isAdmin = user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const canAttendance = isAdmin || hasPerm('canTakeAttendance');
  const canFee = isAdmin || hasPerm('canCollectFee');
  const canSms = isAdmin || hasPerm('canSendSms');
  const canResultsManage = isAdmin || hasPerm('canManageResults');

  const [menuOpen, setMenuOpen] = useState(false);

  const navItems: NavEntry[] = [
    {
      key: 'index',
      label: 'হোম',
      description: 'ড্যাশবোর্ড ও সারসংক্ষেপ',
      href: '/(app)' as Href,
      matchPath: '/',
    },
    {
      key: 'routine',
      label: 'রুটিন',
      description: 'ক্লাসের সময়সূচি',
      href: '/(app)/routine' as Href,
      matchPath: '/routine',
    },
    ...(canAttendance
      ? [
          {
            key: 'attendance',
            label: 'হাজিরা',
            description: 'দৈনিক হাজিরা ও SMS',
            href: '/(app)/attendance' as Href,
            matchPath: '/attendance',
          },
        ]
      : []),
    ...(isStudent || canFee
      ? [
          {
            key: 'fees',
            label: isStudent ? 'ফি / Dues' : 'ফি আদায়',
            description: 'ইনভয়েস ও বকেয়া হিসাব',
            href: '/(app)/fees' as Href,
            matchPath: '/fees',
          },
        ]
      : []),
    ...(isStudent || canResultsManage
      ? [
          {
            key: 'results',
            label: 'ফলাফল',
            description: 'নম্বর, GPA ও র‍্যাঙ্ক',
            href: '/(app)/results' as Href,
            matchPath: '/results',
          },
        ]
      : []),
    ...(canSms
      ? [
          {
            key: 'sms',
            label: 'SMS',
            description: 'টার্গেটেড SMS ও লগ',
            href: '/(app)/sms' as Href,
            matchPath: '/sms',
          },
        ]
      : []),
    ...(canFee
      ? [
          {
            key: 'admission',
            label: 'ভর্তি',
            description: 'ভর্তি ও অ্যাকাডেমিক সেটআপ',
            href: '/(app)/admission' as Href,
            matchPath: '/admission',
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            key: 'students',
            label: 'শিক্ষার্থী তালিকা',
            description: 'ID, রোল ও ফোন নম্বর',
            href: '/(app)/students' as Href,
            matchPath: '/students',
          },
        ]
      : []),
  ];

  const isRouteActive = (matchPath: string) => {
    if (matchPath === '/') {
      return pathname === '/' || pathname === '/index' || pathname === '/(app)';
    }
    return pathname.endsWith(matchPath);
  };

  const currentItem =
    navItems.find((item) => isRouteActive(item.matchPath)) ?? navItems[0];

  const handleSelectNav = (href: Href) => {
    router.navigate(href);
  };

  return (
    <View style={styles.root}>
      <Tabs
        tabBar={() => null}
        screenOptions={{
          headerStyle: { backgroundColor: colors.surface },
          headerTitleStyle: {
            color: colors.textPrimary,
            fontWeight: '700',
            fontSize: 17,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'হোম' }} />
        <Tabs.Screen name="routine" options={{ title: 'রুটিন' }} />
        <Tabs.Screen
          name="attendance"
          options={{
            title: 'হাজিরা',
            href: canAttendance ? ('/attendance' as Href) : null,
          }}
        />
        <Tabs.Screen
          name="fees"
          options={{
            title: isStudent ? 'ফি / Dues' : 'ফি আদায়',
            href: isStudent || canFee ? ('/fees' as Href) : null,
          }}
        />
        <Tabs.Screen
          name="results"
          options={{
            title: 'ফলাফল',
            href: isStudent || canResultsManage ? ('/results' as Href) : null,
          }}
        />
        <Tabs.Screen
          name="sms"
          options={{
            title: 'SMS',
            href: canSms ? ('/sms' as Href) : null,
          }}
        />
        <Tabs.Screen
          name="admission"
          options={{
            title: 'ভর্তি',
            href: canFee ? ('/admission' as Href) : null,
          }}
        />
        <Tabs.Screen
          name="students"
          options={{
            title: 'শিক্ষার্থী তালিকা',
            href: isAdmin ? ('/students' as Href) : null,
          }}
        />
      </Tabs>

      <FloatingMenuTrigger
        currentLabel={currentItem?.label ?? 'হোম'}
        isOpen={menuOpen}
        onPress={() => setMenuOpen(true)}
      />

      <ModuleDialogModal
        visible={menuOpen}
        items={navItems}
        isRouteActive={isRouteActive}
        onSelect={handleSelectNav}
        onClose={() => setMenuOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});