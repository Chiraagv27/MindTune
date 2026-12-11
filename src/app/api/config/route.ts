import { hasServerKey } from '@/lib/providers';
import { withLoggedRoute } from '@/lib/server/withLoggedRoute';

async function getConfig() {
  return Response.json({
    providers: {
      google: hasServerKey('google'),
      openai: hasServerKey('openai'),
      anthropic: hasServerKey('anthropic'),
      groq: hasServerKey('groq'),
    },
  });
}

export const GET = withLoggedRoute('GET /api/config', getConfig);
