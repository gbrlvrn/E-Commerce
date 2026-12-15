import { Text } from "react-email";

import { EmailLayout, emailHeading, emailMuted, emailText } from "./layout";

export interface ContactEmailData {
  name: string;
  email: string;
  topic: string;
  orderNumber: string | null;
  message: string;
}

/** A contact form message, sent to the studio inbox with Reply-To set to the customer. */
export function ContactMessageEmail({ data }: { data: ContactEmailData }) {
  return (
    <EmailLayout preview={`${data.topic} from ${data.name}`}>
      <Text style={emailHeading}>New message: {data.topic}</Text>
      <Text style={emailMuted}>
        From {data.name} ({data.email}){data.orderNumber ? ` about order ${data.orderNumber}` : ""}. Reply to
        this email to answer them.
      </Text>
      <Text style={{ ...emailText, whiteSpace: "pre-wrap" }}>{data.message}</Text>
    </EmailLayout>
  );
}
