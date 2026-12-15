import { Button, Text } from "react-email";

import { EmailLayout, emailButton, emailHeading, emailMuted, emailText } from "./layout";

export interface InviteEmailData {
  inviterName: string;
  roleLabel: string;
  email: string;
  url: string;
  expiresOn: string;
}

export function StaffInviteEmail({ data }: { data: InviteEmailData }) {
  return (
    <EmailLayout preview={`${data.inviterName} invited you to the Nord & Clay team`}>
      <Text style={emailHeading}>Join the Nord &amp; Clay team</Text>
      <Text style={emailText}>
        {data.inviterName} invited you to the Nord &amp; Clay back office as {data.roleLabel}.
      </Text>
      <Text style={emailText}>
        Sign in or create an account with {data.email}, then accept the invitation. The link works until{" "}
        {data.expiresOn} and can be used once.
      </Text>
      <Button href={data.url} style={emailButton}>
        Accept the invitation
      </Button>
      <Text style={{ ...emailMuted, marginTop: "24px" }}>
        Weren’t expecting this? Ignore the email and nothing changes.
      </Text>
    </EmailLayout>
  );
}
