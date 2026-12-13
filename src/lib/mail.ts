import { ApprovalEmail } from "@/emails/approval-email";
import { NotifySubmissionEmail } from "@/emails/notify-submission-to-admin";
import { NotifySubmissionToUserEmail } from "@/emails/notify-submission-to-user";
import { PaymentSuccessEmail } from "@/emails/payment-success";
import RejectionEmail from "@/emails/rejection-email";
import { ResetPasswordEmail } from "@/emails/reset-password";
import VerifyEmail from "@/emails/verify-email";
import { render } from "@react-email/components";
import type { ReactElement } from "react";
import { Resend } from "resend";
import { sendViaSequenzy } from "./sequenzy";

export const resend = new Resend(process.env.RESEND_API_KEY);

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL;

async function sendTransactionalEmail(params: {
  from: string | undefined;
  to: string | undefined;
  subject: string;
  react: ReactElement;
}) {
  if (
    process.env.EMAIL_PROVIDER === "sequenzy" ||
    (!process.env.RESEND_API_KEY && Boolean(process.env.SEQUENZY_API_KEY))
  ) {
    const apiKey = process.env.SEQUENZY_API_KEY;
    if (!apiKey) {
      throw new Error(
        "SEQUENZY_API_KEY is required when EMAIL_PROVIDER=sequenzy",
      );
    }
    const html = await render(params.react);
    await sendViaSequenzy({
      apiKey,
      from: params.from || process.env.EMAIL_FROM || "",
      to: params.to || "",
      subject: params.subject,
      html,
    });
    return;
  }

  await resend.emails.send({
    from: params.from ?? "",
    to: params.to ?? "",
    subject: params.subject,
    react: params.react,
  });
}

export const sendPasswordResetEmail = async (
  userName: string,
  email: string,
  token: string,
) => {
  const resetLink = `${SITE_URL}/auth/new-password?token=${token}`;

  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: email,
    subject: "Reset your password",
    react: ResetPasswordEmail({ userName, resetLink: resetLink }),
  });
};

export const sendVerificationEmail = async (email: string, token: string) => {
  const confirmLink = `${SITE_URL}/auth/new-verification?token=${token}`;

  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: email,
    subject: "Confirm your email",
    react: VerifyEmail({ confirmLink }),
  });
};

export const sendNotifySubmissionEmail = async (
  userName: string,
  userEmail: string,
  itemName: string,
  statusLink: string,
  reviewLink: string,
) => {
  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: userEmail,
    subject: "Thank you for your submission",
    react: NotifySubmissionToUserEmail({
      userName,
      itemName,
      statusLink,
    }),
  });

  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: process.env.RESEND_EMAIL_ADMIN,
    subject: "New submission",
    react: NotifySubmissionEmail({ itemName, reviewLink }),
  });
};

export const sendPaymentSuccessEmail = async (
  userName: string,
  email: string,
  itemLink: string,
) => {
  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: email,
    subject: "Thank your for your submission",
    react: PaymentSuccessEmail({ userName, itemLink }),
  });
};

export const sendApprovalEmail = async (
  userName: string,
  email: string,
  itemLink: string,
) => {
  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: email,
    subject: "Your submission has been approved",
    react: ApprovalEmail({ userName, itemLink }),
  });
};

export const sendRejectionEmail = async (
  userName: string,
  email: string,
  dashboardLink: string,
) => {
  await sendTransactionalEmail({
    from: process.env.RESEND_EMAIL_FROM,
    to: email,
    subject: "Please check your submission",
    react: RejectionEmail({ userName, dashboardLink }),
  });
};
