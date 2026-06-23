import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/fitbite/Layout";

export const Route = createFileRoute("/contact")({
  component: Contact,
});

function Contact() {
  return (
    <Layout>
      <div className="container py-10">
        <h1 className="text-3xl font-bold">Contact Us</h1>

        <p className="mt-4">
          Email: support@fitbite.com
        </p>

        <p>
          Phone: +91 9876543210
        </p>
      </div>
    </Layout>
  );
}