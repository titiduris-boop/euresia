import { Suspense } from "react";
import { redirect } from "next/navigation";

import { PlayableQuestion } from "@/components/playable-question";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { contentVersioningEnabledV2 } from "@/lib/learning/content-version-v2";

const TEST_INTERACTION_ID =
  "44444444-4444-4444-8444-444444444444";

function PlayLoading() {
  return (
    <div className="w-full rounded-xl border p-6">
      <p className="text-sm text-muted-foreground">
        Chargement de la question…
      </p>
    </div>
  );
}

async function PlayContent() {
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
      <div className="w-full rounded-xl border p-6">
        <p>Cette question est indisponible.</p>
      </div>
    );
  }

  const payload = interaction.public_payload as {
    options?: Array<{
      id: string;
      label: string;
    }>;
  };

  if (contentVersioningEnabledV2()) {
    const { data, error } = await createAdminClient().rpc("present_question_v2", {
      p_actor_id: user.id, p_interaction_id: interaction.id,
    });
    if (error || !data) throw new Error("Question indisponible");
    return <PlayableQuestion interactionId={data.id} presentationId={data.presentationId}
      prompt={data.prompt} options={data.publicPayload.options ?? []} />;
  }

  return (
    <PlayableQuestion
      interactionId={interaction.id}
      prompt={interaction.prompt}
      options={payload.options ?? []}
    />
  );
}

export default function PlayPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl items-center p-6">
      <Suspense fallback={<PlayLoading />}>
        <PlayContent />
      </Suspense>
    </main>
  );
}
