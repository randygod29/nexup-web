export const createPageUrl = (pageName) => {
  const routes = {
    Landing: '/',
    Login: '/login',
    BrowseTasks: '/browse',
    BrowsePerformers: '/performers',
    SearchPerformers: '/performers',
    PostTask: '/post-task',
    Dashboard: '/dashboard',
    Messages: '/messages',
    Support: '/support',
    Profile: '/profile',
    Wallet: '/wallet',
    Agreements: '/agreements',
    CompanySettings: '/company-settings',
    TaskDetail: '/task',
    PerformerPublicProfile: '/performer',
    Notifications: '/notifications',
    Onboarding: '/onboarding',
    TeamManagement: '/team',
    JoinTeam: '/join-team',
    MyFavorites: '/favorites',
    MyInvitations: '/invitations',
    Terms: '/terms',
    Privacy: '/privacy',
    AdminDashboard: '/admin',
  };
  if (!routes[pageName]) {
    console.error("Unknown pageName:", pageName);
    return "/__unknown";
  }
  return routes[pageName];
};