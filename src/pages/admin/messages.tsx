import React from 'react';
import type { GetServerSideProps } from 'next';
import SubmissionsList from '@/components/admin/SubmissionsList';
import { adminPageHeaders, getSessionEmail } from '@/lib/blog/auth';
import { listEnquiries, type Enquiry } from '@/lib/enquiries/store';

interface Props {
  email: string;
  items: Enquiry[];
}

export default function AdminMessages(props: Props) {
  return <SubmissionsList type="contact" {...props} />;
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ req, res }) => {
  adminPageHeaders(res);
  const email = getSessionEmail(req);
  if (!email) return { redirect: { destination: '/admin', permanent: false } };
  const items = listEnquiries().filter((e) => e.type === 'contact');
  return { props: { email, items } };
};
