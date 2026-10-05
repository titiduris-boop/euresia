export function normalizeAnswer(
  value: string,
) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    )
    .replace(
      /\s+/g,
      " ",
    );
}

export function validateAnswer(
  interactionType: string,
  answerPayload:
    Record<string, unknown>,
  solutionPayload:
    Record<string, unknown>,
) {
  switch (
    interactionType
  ) {
    case "qcm": {
      return (
        typeof answerPayload.selected_option ===
          "string" &&
        typeof solutionPayload.correct_option_id ===
          "string" &&
        answerPayload.selected_option ===
          solutionPayload.correct_option_id
      );
    }

    case "true_false": {
      return (
        typeof answerPayload.value ===
          "boolean" &&
        typeof solutionPayload.value ===
          "boolean" &&
        answerPayload.value ===
          solutionPayload.value
      );
    }

    case "short_answer": {
      if (
        typeof answerPayload.value !==
          "string" ||
        !Array.isArray(
          solutionPayload.accepted_answers,
        )
      ) {
        return false;
      }

      const answer =
        normalizeAnswer(
          answerPayload.value,
        );

      return (
        solutionPayload.accepted_answers.some(
          (
            acceptedAnswer,
          ) =>
            typeof acceptedAnswer ===
              "string" &&
            normalizeAnswer(
              acceptedAnswer,
            ) === answer,
        )
      );
    }

    default:
      return false;
  }
}

