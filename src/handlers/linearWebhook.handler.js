/**
 * HTTP adapter for Linear webhook events.
 */
export function createLinearWebhookHandler({ issueProcessor }) {
  /**
   * POST /webhook/linear
   * @param {import('express').Request} req
   * @param {import('express').Response} res
   * @param {import('express').NextFunction} next
   */
  return async function handleLinearWebhook(req, res, next) {
    try {
      const result = await issueProcessor.processNewIssue(req.body);

      res.status(200).json({
        ok: true,
        issueId: result.issueId,
        identifier: result.identifier,
        triage: result.triage,
        appliedToLinear: result.appliedToLinear,
      });
    } catch (error) {
      next(error);
    }
  };
}
