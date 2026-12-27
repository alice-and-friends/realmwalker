// What to tell the player after a change that failed. Only a 404 or 422 says for sure that nothing happened:
// after anything else, the server may have made the change and the answer got lost.
export function changeFailedMessage(failure: any): string {
  return failure?.status === 404 || failure?.status === 422
    ? "That didn't work. Your bag has been reloaded."
    : "No answer from the server. Your bag has been reloaded: check it before trying again.";
}
