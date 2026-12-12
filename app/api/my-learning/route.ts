import {
  handleMyLearningGet,
  handleMyLearningPost,
} from "@/lib/my-learning-request";
import { withApiLogging } from "@/lib/request-log";

export const GET = withApiLogging(handleMyLearningGet);
export const POST = withApiLogging(handleMyLearningPost);
