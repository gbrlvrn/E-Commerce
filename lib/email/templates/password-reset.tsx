import { Button, Text } from "react-email";

import { EmailLayout, emailButton, emailHeading, emailMuted, emailText } from "./layout";

export function PasswordResetEmail({ name, url }: { name: string; url: string }) {
  const first = name.split(" ")[0] || name;
  return (
    <EmailLayout preview="Choose a new password for your Nord & Clay account">
      <Text style={emailHeading}>Reset your password</Text>
      <Text style={emailText}>Hi {first},</Text>
      <Text style={emailText}>
        Someone asked to reset the password for your Nord &amp; Clay account. If it was you, choose a new one
        within the next hour.
      </Text>
      <Button href={url} style={emailButton}>
        Choose a new password
      </Button>
      <Text style={{ ...emailMuted, marginTop: "24px" }}>
        If it wasn’t you, ignore this email. Your password stays the same.
      </Text>
    </EmailLayout>
  );
}
