/**
 * V4.10.12 admin inspection is a preview-only, opt-in read operation.
 * Never enable the normal game flow or write a new scoring event.
 */
export function enabledCompletionReadOnlyV41012(input: Readonly<{
  flag: string | undefined;
  vercelEnvironment: string | undefined;
  nodeEnvironment: string | undefined;
}>): boolean {
  const development = input.vercelEnvironment === "development" ||
    (input.vercelEnvironment === undefined && input.nodeEnvironment === "development");
  return input.flag === "1" && (input.vercelEnvironment === "preview" || development);
}
