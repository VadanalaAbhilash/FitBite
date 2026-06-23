import { createFileRoute } from "@tanstack/react-router";
import { Layout } from "@/components/fitbite/Layout";

export const Route = createFileRoute("/privacy")({
  component: Privacy,
});

function Privacy() {
  return (
    <Layout>
      <div className="container py-10">
        <h1 className="text-3xl font-bold">Privacy Policy</h1>
        <p className="mt-4">
          Your privacy policy goes here.
        </p>
      </div>
    </Layout>
  );
}