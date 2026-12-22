export function normalizeProjectUrl(kind, value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw Object.assign(new Error('Enter a valid project URL.'), { status: 400 });
  }

  if (kind === 'github') {
    const repositoryPath = url.pathname.split('/').filter(Boolean);
    if (
      url.protocol !== 'https:'
      || url.hostname.toLowerCase() !== 'github.com'
      || repositoryPath.length !== 2
      || url.search
      || url.hash
      || url.username
      || url.password
      || url.toString().length > 500
    ) {
      throw Object.assign(new Error('Enter a GitHub repository URL in the format https://github.com/owner/repository.'), { status: 400 });
    }
  } else if (kind === 'deployment') {
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.toString().length > 1000) {
      throw Object.assign(new Error('Enter a valid deployed project URL.'), { status: 400 });
    }
  } else {
    throw Object.assign(new Error('Unknown submission type.'), { status: 400 });
  }

  return url.toString();
}
