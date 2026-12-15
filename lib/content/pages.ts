/**
 * Copy for the studio and help pages. Nord & Clay is a fictional studio built
 * as a portfolio project; the policy pages say so plainly rather than
 * pretending to be a real business's legal terms.
 */
import { site } from "../site.ts";

export interface ContentSection {
  heading: string;
  paragraphs: string[];
}

export interface Faq {
  question: string;
  answer: string;
}

export const LAST_UPDATED = "2026-12-12";

export const faqs: { topic: string; items: Faq[] }[] = [
  {
    topic: "Orders and payment",
    items: [
      {
        question: "Which payment methods do you accept?",
        answer:
          "Checkout runs on Stripe, so you can pay by Visa, Mastercard or American Express. Your card details go straight to Stripe and never touch our servers.",
      },
      {
        question: "Can I change or cancel my order?",
        answer: `Write to ${site.email} within 12 hours of ordering and we’ll change or cancel it before it’s packed. Once an order has shipped, use a return instead.`,
      },
      {
        question: "Do prices include VAT?",
        answer:
          "Yes. Every price on the site includes 12% Philippine VAT, and the amount is shown on your cart, checkout and receipt.",
      },
    ],
  },
  {
    topic: "Shipping",
    items: [
      {
        question: "Where do you ship?",
        answer: "Anywhere in the Philippines. We don’t ship internationally yet.",
      },
      {
        question: "How much is shipping?",
        answer:
          "A flat ₱150, and free on orders of ₱3,500 or more after any discount. The cart shows how far you are from free shipping.",
      },
      {
        question: "How long will my order take?",
        answer:
          "We pack within two working days. Metro Manila deliveries usually arrive 1 to 3 working days after that, and 3 to 7 elsewhere. You’ll get a tracking number by email when it ships.",
      },
    ],
  },
  {
    topic: "The pieces",
    items: [
      {
        question: "Why does my piece look a little different from the photo?",
        answer:
          "Every piece is thrown and glazed by hand, and glazes move in the kiln. Expect small variations in colour, speckling and size. That’s the point of handmade.",
      },
      {
        question: "Is your stoneware food safe?",
        answer:
          "Yes. Every glaze is lead-free and food safe. Mugs, plates and bowls are dishwasher and microwave safe; vases and objects are for display and flowers.",
      },
      {
        question: "How do I care for the linen?",
        answer:
          "Machine wash cold with similar colours, line dry, and iron while slightly damp if you like it crisp. It softens with every wash.",
      },
    ],
  },
  {
    topic: "Returns",
    items: [
      {
        question: "What if something arrives broken?",
        answer:
          "Send a photo within 7 days of delivery and we’ll replace it or refund it in full, including shipping. You don’t need to send the pieces back.",
      },
      {
        question: "Can I return something I don’t love?",
        answer:
          "Yes, within 30 days of delivery, unused and in its original wrapping. See Shipping & returns for the details.",
      },
    ],
  },
];

export const shippingSections: ContentSection[] = [
  {
    heading: "Shipping rates",
    paragraphs: [
      "We ship anywhere in the Philippines for a flat ₱150. Orders of ₱3,500 or more, after any discount, ship free.",
      "Every price includes 12% VAT, so the total you see at checkout is the total you pay.",
    ],
  },
  {
    heading: "Delivery times",
    paragraphs: [
      "We pack orders within two working days. Deliveries to Metro Manila usually arrive 1 to 3 working days after that; the rest of the country takes 3 to 7.",
      "You’ll get an email with your tracking number as soon as your order leaves the studio. Signed-in customers can also follow it from their account.",
    ],
  },
  {
    heading: "Packing",
    paragraphs: [
      "Each piece is wrapped in recycled paper and packed in a double-walled box with moulded pulp corners. No plastic fill.",
    ],
  },
  {
    heading: "Breakages",
    paragraphs: [
      `Stoneware is sturdy, but couriers are couriers. If anything arrives chipped or broken, email a photo to ${site.email} within 7 days of delivery. We’ll send a replacement or refund it in full, including shipping, and you don’t need to return the pieces.`,
    ],
  },
  {
    heading: "Returns",
    paragraphs: [
      "You can return unused pieces in their original wrapping within 30 days of delivery. Write to us with your order number and we’ll send a return label.",
      "Refunds go back to your original payment method within 5 working days of the return reaching us. Return shipping is free for breakages and our mistakes; otherwise ₱150 is deducted from the refund.",
      "Pieces from the seconds shelf and gift cards can’t be returned.",
    ],
  },
];

const fictional = `${site.name} is a fictional studio. This site is a portfolio project that shows how a real online shop would be built, and these terms describe how it would work.`;

export const privacySections: ContentSection[] = [
  {
    heading: "About this policy",
    paragraphs: [
      fictional,
      "No real goods are sold. If you create an account, sign up for the newsletter or send a message, the data is handled exactly as described below, but please don’t enter anything you wouldn’t want a demo site to hold.",
    ],
  },
  {
    heading: "What we collect",
    paragraphs: [
      "Account: your name, email address and a hashed password (or your Google profile if you sign in with Google).",
      "Orders: the items, prices, shipping address and phone number you give at checkout. Card details are handled by Stripe and never reach us.",
      "Newsletter and back-in-stock alerts: your email address and what you asked to hear about.",
      "Contact form: your name, email and message, sent to our inbox. Messages aren’t stored on the site.",
    ],
  },
  {
    heading: "Cookies",
    paragraphs: [
      "We use a few strictly necessary cookies: one keeps you signed in, one holds a guest cart, and one remembers a discount code you’ve entered. One more holds a random visitor number so we can count visits and see where checkout gets stuck. It isn’t linked to your name or email, we don’t store your IP address with it, and it’s never shared. If your browser sends Global Privacy Control or Do Not Track, we don’t count you at all. There are no advertising cookies and no third-party trackers.",
    ],
  },
  {
    heading: "Who we share it with",
    paragraphs: [
      "Stripe processes payments, Resend delivers our emails and our database host stores the data. Each only receives what it needs to do that job. We never sell personal data.",
    ],
  },
  {
    heading: "Your rights",
    paragraphs: [
      "Under the Philippine Data Privacy Act of 2012 you can ask to see, correct or delete your data. Signed-in customers can edit their profile and delete their account from the account page; for anything else, write to us.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [`Questions about this policy: ${site.email}.`],
  },
];

export const termsSections: ContentSection[] = [
  {
    heading: "About these terms",
    paragraphs: [
      fictional,
      "Checkout runs in Stripe’s test mode, so no real payment is taken and nothing is shipped.",
    ],
  },
  {
    heading: "Orders",
    paragraphs: [
      "An order is confirmed when payment succeeds and you receive a confirmation email. If a piece turns out to be out of stock after you’ve paid, we’ll tell you within one working day and refund it in full.",
      "Prices are in Philippine pesos and include VAT. We can correct obvious pricing mistakes before an order ships.",
    ],
  },
  {
    heading: "Handmade variation",
    paragraphs: [
      "Each piece is made by hand. Small differences in colour, glaze, size and texture from the photos are part of the work, not defects.",
    ],
  },
  {
    heading: "Shipping and returns",
    paragraphs: ["Delivery times, breakages and returns are covered on the Shipping & returns page."],
  },
  {
    heading: "Discount codes",
    paragraphs: [
      "One code per order. Codes have the limits shown when you apply them (dates, minimum spend, number of uses) and can’t be exchanged for cash.",
    ],
  },
  {
    heading: "Accounts",
    paragraphs: [
      "Keep your password to yourself. We may suspend accounts used for fraud or abuse. You can delete your account at any time.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [`Questions about these terms: ${site.email}.`],
  },
];

export const aboutSections: ContentSection[] = [
  {
    heading: "Made slowly, on purpose",
    paragraphs: [
      "Nord & Clay started as a single wheel in a Quezon City garage and grew into a small studio that throws, glazes and fires everything in house. Linen is cut and sewn a few streets away by a two-person workroom we’ve worked with from the start.",
      "We make in small batches, around forty pieces a firing, so a glaze you love may sell out before the next kiln opens. We’d rather make fewer, better things than keep a warehouse full.",
    ],
  },
  {
    heading: "What we care about",
    paragraphs: [
      "Things for everyday use. A mug should feel right in the hand on a Tuesday morning, not only look good on a shelf.",
      "Honest materials: stoneware clay, lead-free glazes we mix ourselves, and linen that softens rather than wears out.",
      "Packaging without plastic, and a studio kiln that we fire full every time.",
    ],
  },
];
