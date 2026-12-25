export function npmDistTag(version) {
  if (typeof version !== 'string' || version.length === 0)
    throw new TypeError('A package version is required.');
  return version.includes('-') ? 'alpha' : 'latest';
}

if (
  process.argv[1] &&
  import.meta.url === new URL(process.argv[1], 'file:').href
)
  console.log(npmDistTag(process.argv[2]));
