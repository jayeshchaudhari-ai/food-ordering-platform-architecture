import React, { useState } from 'react';
import { Tabs, Tab, Box, Typography, List, ListItem, Link, Paper } from '@mui/material';

const Section = ({ title, children }) => (
  <>
    <Typography variant="h6" sx={{ mt: 4, mb: 1 }}>{title}</Typography>
    {children}
  </>
);

// 1. PRIVACY POLICY
const PrivacyPolicyContent = () => (
  <Box sx={{ p: 4 }}>
    <Typography variant="h5" gutterBottom>Privacy Policy</Typography>
    <Typography>
      This Privacy Policy describes how New Regal Palace collects, uses, shares, and protects your personal data through our app and website <Link href="https://www.regalchoice.in" target="_blank">regalchoice.in</Link>.
    </Typography>
    <Section title="1. Information We Collect">
      <List>
        <ListItem>Personal Data: name, phone number, address, email</ListItem>
        <ListItem>Order data, payment history, preferences</ListItem>
        <ListItem>Device & browser details, IP address</ListItem>
        <ListItem>Location (if permission granted)</ListItem>
      </List>
    </Section>
    <Section title="2. Purpose of Use">
      <List>
        <ListItem>Process and deliver food orders</ListItem>
        <ListItem>Send order updates and offers</ListItem>
        <ListItem>Improve user experience and services</ListItem>
        <ListItem>Comply with legal obligations</ListItem>
      </List>
    </Section>
    <Section title="3. Payment Security">
      <Typography>All payments are processed via Razorpay. No card or wallet information is stored by us. Read their policy <Link href="https://razorpay.com/privacy/">here</Link>.</Typography>
    </Section>
    <Section title="4. Cookies and Tracking">
      <Typography>We use cookies to save preferences, track traffic and session behavior. You can disable cookies in your browser settings.</Typography>
    </Section>
    <Section title="5. Your Rights">
      <Typography>You can request access, correction, or deletion of your data. Email us at <Link href="mailto:jayeshchaudhari@hotelregaalpalace.com">jayeshchaudhari@hotelregaalpalace.com</Link>.</Typography>
    </Section>
  </Box>
);

// 2. TERMS & CONDITIONS
const TermsContent = () => (
  <Box sx={{ p: 4 }}>
    <Typography variant="h5" gutterBottom>Terms & Conditions</Typography>
    <Section title="1. Eligibility">
      <Typography>Users must be 18+. Fake orders, abuse, or multiple cancellations may lead to account suspension and legal action.</Typography>
    </Section>
    <Section title="2. Account Use">
      <Typography>You are responsible for activities under your account. Keep your login credentials confidential.</Typography>
    </Section>
    <Section title="3. Order Policy">
      <Typography>Orders once placed cannot be modified. Ensure all delivery details are correct before confirming.</Typography>
    </Section>
    <Section title="4. Pricing">
      <Typography>All prices include applicable taxes. Prices may change without notice. Final price shown before placing order is binding.</Typography>
    </Section>
    <Section title="5. Delivery Timeline">
      <Typography>We aim to deliver within estimated times but delays may occur due to location, traffic, or rider availability.</Typography>
    </Section>
    <Section title="6. Misuse & Legal Action">
      <Typography>Fraudulent or repeated misuse may result in legal action under applicable Indian cyber and consumer laws.</Typography>
    </Section>
    <Section title="7. Intellectual Property">
      <Typography>All content is the property of New Regal Palace. Unauthorized reproduction or use is strictly prohibited.</Typography>
    </Section>
  </Box>
);

// 3. REFUND & CANCELLATION POLICY
const RefundContent = () => (
  <Box sx={{ p: 4 }}>
    <Typography variant="h5" gutterBottom>Refund & Cancellation Policy</Typography>
    <Section title="1. Cancellations">
      <Typography>Orders may be cancelled <strong>within 1 minute</strong> of placement. After that, cancellation is not allowed to avoid food wastage.</Typography>
    </Section>
    <Section title="2. Refund Eligibility">
      <List>
        <ListItem>Valid cancellations (within 1 min) are refunded in full</ListItem>
        <ListItem>No refund for late cancellation, incorrect address, or customer absence</ListItem>
        <ListItem>Refunds may take 5–7 business days</ListItem>
      </List>
    </Section>
    <Section title="3. Failed Deliveries">
      <Typography>If failure is due to us (e.g., rider didn’t reach), refund or reattempt will be offered. No refund for user-side errors.</Typography>
    </Section>
  </Box>
);

// 4. SHIPPING & DELIVERY POLICY
const ShippingContent = () => (
  <Box sx={{ p: 4 }}>
    <Typography variant="h5" gutterBottom>Shipping & Delivery Policy</Typography>
    <Section title="1. Delivery Coverage">
      <Typography>We deliver within city limits of Jalgaon. You must check serviceability at checkout. Orders placed outside delivery zones may be rejected.</Typography>
    </Section>
    <Section title="2. Delivery Timing">
      <Typography>Estimated delivery time is 30–60 minutes, depending on restaurant load, traffic, weather, and rider availability.</Typography>
    </Section>
    <Section title="3. Rider Assignment">
      <Typography>Orders are delivered by both in-house and third-party riders. We ensure hygiene, speed, and professionalism at all times.</Typography>
    </Section>
    <Section title="4. Customer Responsibility">
      <Typography>Customers must ensure correct contact number and delivery address. Failure to receive the order at the location may lead to cancellation without refund.</Typography>
    </Section>
    <Section title="5. Delays and Exceptions">
      <Typography>Unexpected delays due to rain, roadblocks, or high volume may affect delivery. We appreciate your understanding.</Typography>
    </Section>
  </Box>
);

// 5. CONTACT US
const Contactus = () => (
  <Box sx={{ p: 4 }}>
    <Typography variant="h5" gutterBottom>Contact Us</Typography>
    <Typography>
      For queries or concerns, please contact:
      <br />
      Name: <strong>Jayesh Chaudhari</strong>
      <br />
      Email: <Link href="mailto:jayeshchaudhari@hotelregaalpalace.com">jayeshchaudhari@hotelregaalpalace.com</Link>
      <br />
      Phone: <Link href="tel:+919657221322">+91 9657221322</Link>
      <br />
      Address: <Link href="https://www.google.com/maps/place/New+Regal+Palace/@20.866631,75.566311,15z/data=!4m5!3m4!1s0x3bd9111111111111:0x3bd9111111111111!8m2!3d20.866631!4d75.566311">324 Sugan Heights, Near New Busstand, Jalgaon 425001, Maharashtra, India</Link>
    </Typography>
  </Box>
);

// MAIN COMPONENT
const PolicyTabs = () => {
  const [value, setValue] = useState(0);
  const handleChange = (_, newVal) => setValue(newVal);

  return (
    <Paper sx={{ maxWidth: 1000, mx: 'auto', mt: 5, mb: 10 }}>
      <Tabs value={value} onChange={handleChange} indicatorColor="primary" textColor="primary" variant="scrollable" scrollButtons="auto">
        <Tab label="Privacy Policy" />
        <Tab label="Terms & Conditions" />
        <Tab label="Refund & Cancellation" />
        <Tab label="Shipping & Delivery" />
        <Tab label="Contact Us" />
      </Tabs>
      {value === 0 && <PrivacyPolicyContent />}
      {value === 1 && <TermsContent />}
      {value === 2 && <RefundContent />}
      {value === 3 && <ShippingContent />}
      {value === 4 && <Contactus/>}

    </Paper>
  );
};

export default PolicyTabs;
