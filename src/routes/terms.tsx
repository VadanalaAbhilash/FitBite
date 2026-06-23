import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/fitbite/Layout";

export const Route = createFileRoute("/terms")({
  component: Terms,
});

function Terms() {
  return (
    <Layout>
      <div className="container py-10">
        <h1 className="text-3xl font-bold">Terms & Conditions</h1>
        <p className="mt-4">
          Terms and Conditions page.
        </p>
      </div>
    </Layout>
  );
}