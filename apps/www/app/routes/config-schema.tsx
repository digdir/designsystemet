import { data } from 'react-router';
import { getFileFromContentDir } from '~/_utils/files.server';
import type { Route } from './+types/config-schema';

export const loader = async ({ params: { version } }: Route.LoaderArgs) => {
  /* get JSON schema from /content/schemas/config/{VERSION} */
  /* only plain file names like `1.25.0.json`, never a path */
  const file = /^[\w.-]+$/.test(version)
    ? getFileFromContentDir(`schemas/config/${version}`)
    : '';

  if (!file) {
    throw new Response('File not found', { status: 404 });
  }

  return data(JSON.parse(file), {
    headers: {
      'Content-Type': 'application/json',
    },
    status: 200,
  });
};
