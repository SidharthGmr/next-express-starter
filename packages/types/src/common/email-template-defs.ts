/**
 * The catalog of editable transactional emails. Each key matches a file in
 * `apps/api/src/templetes/<key>.html` - the file is the default; an `EmailTemplate` DB row
 * overrides it. `variables` are the placeholders that template's dispatcher actually fills,
 * and `sampleData` feeds the admin editor's preview and test sends. Brand values
 * (PlatformName, WebsiteUrl, appName, siteUrl, logoUrl, year) are injected on every send,
 * so they are listed once below instead of per template.
 */

export interface EmailTemplateDef {
  key: string;
  name: string;
  description: string;
  defaultSubject: string;
  variables: string[];
  sampleData: Record<string, string>;
}

export const EMAIL_TEMPLATE_BRAND_VARIABLES = ["PlatformName", "WebsiteUrl", "appName", "siteUrl", "cdnUrl", "logoUrl", "year"];


export const EMAIL_TEMPLATE_DEFS: EmailTemplateDef[] = [
  {
    key: "welcome",
    name: "Welcome",
    description: "Greets a new user after their account is created.",
    defaultSubject: "Welcome to {{PlatformName}}!",
    variables: ["Name", "LoginLink", "SupportEmail"],
    sampleData: {
      Name: "Aarav Sharma",
      LoginLink: "https://example.com/login",
      SupportEmail: "support@example.com",
    },
  },
  {
    key: "verify-email",
    name: "Verify Email",
    description: "Sent on sign-up with the link that confirms the user's email address.",
    defaultSubject: "Verify your email · {{PlatformName}}",
    variables: ["name", "verifyUrl", "expiresIn"],
    sampleData: {
      name: "Aarav Sharma",
      verifyUrl: "https://example.com/verify-email?token=sample-token",
      expiresIn: "60 minutes",
    },
  },
  {
    key: "otp",
    name: "One-Time Code (Forgot Password)",
    description: "Carries the one-time verification code sent when an account is created or re-verified.",
    defaultSubject: "{{OTP_CODE}} is your {{PlatformName}} verification code",
    variables: ["FirstName", "OTP_CODE", "OtpExpiryMinutes"],
    sampleData: {
      FirstName: "Aarav",
      OTP_CODE: "482913",
      OtpExpiryMinutes: "10",
    },
  },
  {
    key: "reset-password",
    name: "Reset Password",
    description: "Sent from the forgot-password flow with the secure reset link.",
    defaultSubject: "Reset your password · {{PlatformName}}",
    variables: ["name", "resetUrl", "expiresIn"],
    sampleData: {
      name: "Aarav Sharma",
      resetUrl: "https://example.com/reset-password?token=sample-token",
      expiresIn: "30 minutes",
    },
  },
  {
    key: "contact-message",
    name: "Contact Message",
    description: "Forwards a contact-form submission to the store admin inbox.",
    defaultSubject: "New contact message: {{subject}} - {{name}}",
    variables: ["name", "email", "phone", "subject", "messageBody", "receivedAt", "replyTo"],
    sampleData: {
      name: "Aarav Sharma",
      email: "aarav.sharma@example.com",
      phone: "+91 99720 44556",
      subject: "Question about bulk pricing",
      messageBody: "Hi, do you offer discounts on orders of 50+ units? Thanks!",
      receivedAt: "28 Oct 2026, 10:04 am",
      replyTo: "aarav.sharma@example.com",
    },
  },
  {
    key: "user-registered",
    name: "User Registered (Admin Alert)",
    description: "Notifies the admin that a new user signed up.",
    defaultSubject: "New user registered · {{Name}}",
    variables: ["Name", "Email", "Phone", "Status", "adminUrl"],
    sampleData: {
      Name: "Aarav Sharma",
      Email: "aarav.sharma@example.com",
      Phone: "+91 99720 44556",
      Status: "PENDING",
      adminUrl: "https://example.com/admin/users",
    },
  },
  {
    key: "welcome_newsletter",
    name: "Newsletter Welcome",
    description: "Confirms a visitor's subscription to the newsletter.",
    defaultSubject: "Welcome to the {{PlatformName}} newsletter",
    variables: ["Email"],
    sampleData: {
      Email: "aarav.sharma@example.com",
    },
  },
  {
    key: "newsletter",
    name: "Newsletter Issue",
    description: "A regular newsletter issue sent to subscribers: headline, two stories and one call to action.",
    defaultSubject: "{{Headline}} · {{PlatformName}}",
    variables: [
      "IssueLabel",
      "Headline",
      "IntroText",
      "Article1Title",
      "Article1Text",
      "Article1Url",
      "Article2Title",
      "Article2Text",
      "Article2Url",
      "CtaLabel",
      "CtaUrl",
      "Email",
      "UnsubscribeUrl",
    ],
    sampleData: {
      IssueLabel: "Issue #12 · December 2026",
      Headline: "What shipped this month",
      IntroText:
        "A quick look at what changed since the last issue: a faster media library, cleaner auth screens, and a handful of fixes you asked for.",
      Article1Title: "Direct-to-Cloudinary uploads",
      Article1Text: "Images now go straight from the browser to the CDN, so large files upload faster and never hit a server body limit.",
      Article1Url: "https://example.com/blog/cloudinary-uploads",
      Article2Title: "A new look for sign-in",
      Article2Text: "The account screens were rebuilt with a split layout: your brand on the left, a cleaner form on the right.",
      Article2Url: "https://example.com/blog/new-auth-screens",
      CtaLabel: "Read the full changelog",
      CtaUrl: "https://example.com/changelog",
      Email: "aarav.sharma@example.com",
      UnsubscribeUrl: "https://example.com/unsubscribe?token=sample-token",
    },
  },
];
