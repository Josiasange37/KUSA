/* English copy of the shared content in content.ts.
   Same shapes, same order, same slugs/keys/images: only the words change. */
import type { Sector, Solution } from "@/lib/content";

export const SOLUTIONS_EN: Solution[] = [
  {
    slug: "liens-de-paiement",
    name: "Payment links",
    menu: "A link to send by WhatsApp, SMS or email. No website needed.",
    title: ["One link,", "one payment."],
    intro:
      "A link with an amount and a reason, sent by WhatsApp, SMS or email. Your customer pays with Orange Money, MTN MoMo or card. No website, no code.",
    forWho: "Shops, hotels, freelancers, WhatsApp sellers",
    needs: "A KUSA account and a phone",
    where: "On their phone, wherever they are",
    setup: "No development needed",
    steps: [
      { t: "Create the link", d: "Fixed or open amount, reason, business name. The link is ready right away." },
      { t: "Share it", d: "By WhatsApp, SMS, email or on your social media." },
      { t: "Your customer pays", d: "They open the link, choose how to pay and confirm." },
      { t: "You keep track", d: "Every payment shows up: successful, pending or failed." },
    ],
    uses: [
      { t: "Booking deposit", d: "A hotel sends the deposit link while the guest is booking over the phone." },
      { t: "WhatsApp order", d: "A shop collects payment for the order before sending out the delivery." },
      { t: "Freelancer invoice", d: "A freelancer adds the link to their invoice to get paid faster." },
    ],
    image: {
      src: "/images/usecase-retail-photo.jpg",
      alt: "A shopkeeper hands a phone to a customer to pay",
      caption: "Paying at the counter of a clothing shop",
    },
    band: {
      src: "/images/quartier-bonadibong-douala-01.jpg",
      alt: "Buildings in the Bonadibong neighbourhood of Douala under a blue sky",
      line: "Your customer is across town. The link gets there in a second.",
      where: "Bonadibong neighbourhood, Douala",
    },
  },
  {
    slug: "paiement-en-boutique",
    name: "In-store payment",
    menu: "At the till: a QR code or a payment request on the customer's phone.",
    title: ["At the till,", "no change needed."],
    // À CONFIRMER : mode d'encaissement en point de vente (QR code / demande de paiement Mobile Money).
    intro:
      "Enter the amount at the counter. Your customer scans your QR code or gets the request on their phone, then confirms. No more hunting for change.",
    forWho: "Supermarkets, bars, restaurants, pharmacies",
    needs: "A KUSA account and the till phone",
    where: "At the counter, right in front of you",
    setup: "No equipment to buy",
    steps: [
      { t: "Enter the amount", d: "From your KUSA dashboard, on a phone or computer." },
      { t: "The customer confirms", d: "They scan the QR code or get the request, then confirm with their PIN." },
      { t: "The till is notified", d: "The status updates live: you know at once whether it's paid." },
      { t: "At closing, it's all there", d: "One history for every payment method, ready for the accounts." },
    ],
    uses: [
      { t: "Supermarket", d: "Several tills, one account: each payment is linked to its till." },
      { t: "Bar and snack bar", d: "Customers settle the bill from their table, without waiting for change." },
      { t: "Pharmacy", d: "Fast checkout, with a receipt and history for the accounts." },
    ],
    image: {
      src: "/images/vegetable-market-in-douala.jpg",
      alt: "A child walks down a covered aisle of the Douala vegetable market",
      caption: "Vegetable market, Douala",
    },
    band: {
      src: "/images/cameroon-market-in-yaounde.jpg",
      alt: "An aisle of the Yaoundé central market, with fruit and vegetable stalls",
      line: "At the counter, customers always have their phone. Not always the change.",
      where: "Central market, Yaoundé",
    },
  },
  {
    slug: "paiement-en-ligne",
    name: "Online payment",
    menu: "An API for your website or app. Sandbox included.",
    title: ["One API,", "every method."],
    intro:
      "One integration for Orange Money, MTN MoMo and cards, on your website or app. REST, signed webhooks, free sandbox.",
    forWho: "E-commerce, startups, platforms, apps",
    needs: "A developer and a few lines of code",
    where: "On your website or app",
    setup: "REST integration, free sandbox",
    steps: [
      { t: "Get your test keys", d: "Sandbox open as soon as you create your account, no real money involved." },
      { t: "Create a payment", d: "One POST with the amount in XAF, the channel and the customer's number." },
      { t: "Receive the status", d: "A signed webhook tells you: pending, success or failed." },
      { t: "Go live", d: "Production keys once your application is approved." },
    ],
    uses: [
      { t: "Online shop", d: "Take payment for orders on your website, whatever your customer's operator." },
      { t: "Subscriptions", d: "Charge a fixed amount every month for a service or a course." },
      { t: "Marketplace", d: "Bring all your sellers' payments together on a single API." },
    ],
    image: {
      src: "/images/pricing-collaboration.png",
      alt: "Two people working side by side on their laptops in an office",
      caption: "A tech team integrating the KUSA API",
    },
    band: {
      src: "/images/quartier-bonadibong-douala-01.jpg",
      alt: "Buildings in the Bonadibong neighbourhood of Douala under a blue sky",
      line: "Your customers pay with their own operator. You get a single status.",
      where: "Bonadibong neighbourhood, Douala",
    },
  },
];

export const SECTORS_EN: Sector[] = [
  {
    key: "supermarches",
    name: "Supermarkets",
    text: "Every till accepts Orange Money, MTN MoMo and cards. The whole day in one history.",
    uses: "In-store payment · end-of-day reconciliation",
    img: "/images/cameroon-market-in-yaounde.jpg",
    alt: "Fruit and vegetable stalls at the Yaoundé central market",
  },
  {
    key: "boutiques",
    name: "Shops",
    text: "A QR code at the counter, a WhatsApp link for remote orders.",
    uses: "In-store payment · payment links",
    img: "/images/usecase-retail-photo.jpg",
    alt: "A shopkeeper takes a customer's payment at the shop counter",
  },
  {
    key: "bars",
    name: "Bars and restaurants",
    text: "The bill is paid on the customer's phone. No more running around for change.",
    uses: "In-store payment",
    img: "/images/vegetable-market-in-douala.jpg",
    alt: "A covered aisle of the Douala vegetable market",
  },
  {
    key: "hotels",
    name: "Hotels",
    text: "Deposit by payment link at booking, balance at the front desk. Every night is tracked.",
    uses: "Payment links · in-store payment",
    img: "/images/quartier-bonadibong-douala-01.jpg",
    alt: "Buildings in the Bonadibong neighbourhood of Douala under a blue sky",
  },
  {
    key: "startups",
    name: "Startups",
    text: "Documented API, free sandbox, signed webhooks: integrated in an afternoon.",
    uses: "Online payment · API",
    img: "/images/pricing-collaboration.png",
    alt: "Two people working on computers in an office",
  },
  {
    key: "ecommerce",
    name: "E-commerce",
    text: "Every operator on your website, every order tracked live.",
    uses: "Online payment · payment links",
    img: "/images/hero-woman-hires.png",
    alt: "A smiling shopkeeper shows the payment confirmation on her phone",
  },
];

export const FAQ_EN: { q: string; a: string }[] = [
  {
    q: "What is KUSA?",
    a: "One account to accept Orange Money, MTN MoMo and cards in XAF: in store, by link or online.",
  },
  {
    q: "Who can open an account?",
    a: "Any business in Cameroon, from the snack bar to the supermarket, from the freelancer to the startup.",
  },
  {
    q: "How do I open an account?",
    a: "Email, password, a description of your business. The KUSA team then reviews your application for production.",
  },
  {
    q: "Do I need a website?",
    a: "No. Payment links and in-store payment work from your phone.",
  },
  {
    q: "Do I need a developer?",
    a: "Only for the API. Everything else is done from your KUSA dashboard.",
  },
  {
    q: "Which payment methods can my customers use?",
    a: "Orange Money, MTN Mobile Money and Visa and Mastercard cards. More methods are on the way.",
  },
  {
    q: "How much does it cost?",
    a: "The account, sandbox and payment links are free. A commission applies to successful payments only: 1% in store, 1.5% online and by payment link, tax included.",
  },
  {
    q: "How do I track my payments?",
    a: "In your dashboard, every payment has its status (successful, pending, failed) and you can export the history.",
  },
  {
    q: "Is KUSA a bank?",
    a: "No. KUSA integrates the official payment APIs; it is neither a payment institution nor a PSP.",
  },
  {
    q: "How do I contact the team?",
    a: "Through the Contact page or at contact@kusa.cm. We reply in French.",
  },
];

/* Display labels only. The submitted values stay the French ones in content.ts,
   which the server actions validate against. Same order as BUSINESS_TYPES. */
export const BUSINESS_TYPES_EN: string[] = [
  "Startup",
  "Supermarket",
  "Shop",
  "Bar or snack bar",
  "Restaurant",
  "Hotel",
  "E-commerce",
  "Pharmacy",
  "Freelancer",
  "Other",
];
/* Same order as CONTACT_SUBJECTS */
export const CONTACT_SUBJECTS_EN: string[] = ["Request a demo", "Open an account", "Pricing", "Technical support", "Other"];
