import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

type AdminClient = ReturnType<
  typeof createAdminClient
>;

const DAY_MS =
  24 * 60 * 60 * 1000;

function isValidTimezone(
  timezone: string,
) {
  try {
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone: timezone,
      },
    ).format();

    return true;
  } catch {
    return false;
  }
}

function getActivityDate(
  isoDate: string,
  timezone: string,
) {
  const date =
    new Date(isoDate);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    throw new Error(
      "Invalid completion date",
    );
  }

  const formatter =
    new Intl.DateTimeFormat(
      "en-CA",
      {
        timeZone: timezone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      },
    );

  const parts =
    formatter.formatToParts(
      date,
    );

  const year =
    parts.find(
      (part) =>
        part.type === "year",
    )?.value;

  const month =
    parts.find(
      (part) =>
        part.type === "month",
    )?.value;

  const day =
    parts.find(
      (part) =>
        part.type === "day",
    )?.value;

  if (
    !year ||
    !month ||
    !day
  ) {
    throw new Error(
      "Unable to calculate activity date",
    );
  }

  return `${year}-${month}-${day}`;
}

function dateToDayNumber(
  date: string,
) {
  const [
    year,
    month,
    day,
  ] = date
    .split("-")
    .map(Number);

  return Math.floor(
    Date.UTC(
      year,
      month - 1,
      day,
    ) / DAY_MS,
  );
}

function rebuildStreak(
  activityDates: string[],
) {
  if (
    activityDates.length === 0
  ) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      lastActiveDate: null,
    };
  }

  let currentStreak = 0;
  let longestStreak = 0;

  let previousDate:
    string | null = null;

  for (
    const activityDate
    of activityDates
  ) {
    if (!previousDate) {
      currentStreak = 1;
    } else {
      const difference =
        dateToDayNumber(
          activityDate,
        ) -
        dateToDayNumber(
          previousDate,
        );

      if (difference === 1) {
        currentStreak += 1;
      } else if (
        difference > 1
      ) {
        currentStreak = 1;
      }
    }

    longestStreak =
      Math.max(
        longestStreak,
        currentStreak,
      );

    previousDate =
      activityDate;
  }

  return {
    currentStreak,
    longestStreak,
    lastActiveDate:
      activityDates[
        activityDates.length - 1
      ],
  };
}

export async function ensureMissionCompletionStreak({
  admin,
  userId,
  missionRunId,
  completedAt,
}: {
  admin: AdminClient;
  userId: string;
  missionRunId: string;
  completedAt: string;
}) {
  // ------------------------------------------------------
  // User timezone
  // ------------------------------------------------------

  const {
    data: profile,
    error: profileError,
  } = await admin
    .from("profiles")
    .select("timezone")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    throw profileError;
  }

  const profileTimezone =
    profile?.timezone ??
    "UTC";

  const timezone =
    isValidTimezone(
      profileTimezone,
    )
      ? profileTimezone
      : "UTC";

  // Important:
  // use Mission completion time,
  // not retry time.
  const activityDate =
    getActivityDate(
      completedAt,
      timezone,
    );

  // ------------------------------------------------------
  // Immutable daily fact
  // ------------------------------------------------------

  const {
    error: insertError,
  } = await admin
    .from("streak_events")
    .insert({
      user_id: userId,

      activity_date:
        activityDate,

      source_mission_run_id:
        missionRunId,

      timezone,
    });

  let streakEventCreated =
    true;

  if (insertError) {
    if (
      insertError.code ===
      "23505"
    ) {
      // Same day already credited
      // OR this Mission was already processed.
      streakEventCreated =
        false;
    } else {
      throw insertError;
    }
  }

  // ------------------------------------------------------
  // Rebuild state from immutable events
  // ------------------------------------------------------

  const {
    data: events,
    error: eventsError,
  } = await admin
    .from("streak_events")
    .select("activity_date")
    .eq("user_id", userId)
    .order(
      "activity_date",
      {
        ascending: true,
      },
    );

  if (
    eventsError ||
    !events
  ) {
    throw (
      eventsError ??
      new Error(
        "Unable to load streak events",
      )
    );
  }

  const activityDates =
    events.map(
      (event) =>
        event.activity_date,
    );

  const streak =
    rebuildStreak(
      activityDates,
    );

  // ------------------------------------------------------
  // Save derived cache
  // ------------------------------------------------------

  const {
    error: streakError,
  } = await admin
    .from("user_streaks")
    .upsert(
      {
        user_id: userId,

        current_streak:
          streak.currentStreak,

        longest_streak:
          streak.longestStreak,

        last_active_date:
          streak.lastActiveDate,
      },
      {
        onConflict:
          "user_id",
      },
    );

  if (streakError) {
    throw streakError;
  }

  return {
    currentStreak:
      streak.currentStreak,

    longestStreak:
      streak.longestStreak,

    lastActiveDate:
      streak.lastActiveDate,

    activityDate,

    timezone,

    streakEventCreated,
  };
}