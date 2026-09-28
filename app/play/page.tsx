import { redirect } from "next/navigation";

import { PlayableQuestion } from "@/components/playable-question";
import { createClient } from "@/lib/supabase/server";

const TEST_INTERACTION_ID =
  "44444444-4444-4444-8444-444444444444";

export default async function PlayPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const { data: interaction, error } = await supabase
    .from("interactions")
    .select(`
      id,
      prompt,
      public_payload,
      interaction_type,
      base_difficulty
    `)
    .eq("id", TEST_INTERACTION_ID)
    .eq("validation_status", "validated")
    .single();

  if (error || !interaction) {
    return (
      <main className="mx-auto max-w-xl p-8">
        <p>Interaction introuvable.</p>
      </main>
    );
  }

  const payload = interaction.public_payload as {
    options?: Array<{
      id: string;
      label: string;
    }>;
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
      <PlayableQuestion
        interactionId={interaction.id}
        prompt={interaction.prompt}
        options={payload.options ?? []}
      />
    </main>
  );
}