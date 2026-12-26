/** Every internal page of the site, in one place, so nav, footer and in-page links all point at the same URLs. */
export const ROUTES = {
  home: "/",
  /** "Our mission" is the Why section of the landing page. */
  mission: "/#why",
  terms: "/terms",
  privacy: "/privacy",
  signIn: "/sign-in",
  signUp: "/sign-up",
  invite: "/invite",
  emailConfirmed: "/email-confirmed",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  dashboard: "/dashboard",
  profile: "/profile",
  publicProfile: (username: string) => `/@${username}`,
  onboarding: "/onboarding",
  settingsAccount: "/settings/account",
  settingsNotifications: "/settings/notifications",
  settingsLearning: "/settings/learning",
  settingsAppearance: "/settings/appearance",
  settingsConfirmEmail: "/settings/confirm-email",
  /** Pages inside the signed-in app (the shell with the side menu), all under /learn. */
  app: {
    paths: "/learn/paths",
    pathTopic: (slug: string) => `/learn/paths/${slug}`,
    library: "/learn/library",
    saved: "/learn/saved",
    help: "/learn/help",
    submit: "/learn/submit",
  },
} as const;
