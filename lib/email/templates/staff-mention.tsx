import { Button, Text } from "react-email";

import { EmailLayout, emailButton, emailHeading, emailMuted, emailText } from "./layout";

export interface MentionEmailData {
  recipientName: string;
  authorName: string;
  customerName: string;
  note: string;
  url: string;
}

export function StaffMentionEmail({ data }: { data: MentionEmailData }) {
  const first = data.recipientName.split(" ")[0] || data.recipientName;
  return (
    <EmailLayout preview={`${data.authorName} mentioned you in a note about ${data.customerName}`}>
      <Text style={emailHeading}>You were mentioned</Text>
      <Text style={emailText}>Hi {first},</Text>
      <Text style={emailText}>
        {data.authorName} mentioned you in an internal note about {data.customerName}:
      </Text>
      <Text
        style={{ ...emailText, borderLeft: "3px solid #e2ded5", paddingLeft: "12px", whiteSpace: "pre-wrap" }}
      >
        {data.note}
      </Text>
      <Button href={data.url} style={emailButton}>
        Open the customer
      </Button>
      <Text style={{ ...emailMuted, marginTop: "24px" }}>
        Internal notes are only visible to the Nord &amp; Clay team.
      </Text>
    </EmailLayout>
  );
}
