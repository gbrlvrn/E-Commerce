import { Button, Text } from "react-email";

import { EmailLayout, emailButton, emailHeading, emailMuted, emailText } from "./layout";

export interface BackInStockEmailData {
  productName: string;
  variantTitle: string;
  url: string;
}

export function BackInStockEmail({ data }: { data: BackInStockEmailData }) {
  return (
    <EmailLayout preview={`${data.productName} is back in stock`}>
      <Text style={emailHeading}>It’s back: {data.productName}</Text>
      <Text style={emailText}>
        You asked us to tell you when {data.productName} ({data.variantTitle}) was back in stock. It is, for
        now. Small batches sell through, so we can’t hold one for you.
      </Text>
      <Button href={data.url} style={emailButton}>
        See it in the shop
      </Button>
      <Text style={{ ...emailMuted, marginTop: "24px" }}>
        This is the only email we’ll send about it. You aren’t on any mailing list.
      </Text>
    </EmailLayout>
  );
}
