export const REPOSITORY = 'Mootaz12/backini';
export const LATEST_RELEASE_URL = `https://api.github.com/repos/${REPOSITORY}/releases/latest`;
export const DOWNLOADS_URL = `https://github.com/${REPOSITORY}/releases/download/`;

/** Of what runs from the code: it is not updated. */
export const DEV_VERSION = 'dev';

export const RELEASE_TIMEOUT_MS = 10_000;
export const UPDATE_DOWNLOAD_TIMEOUT_MS = 15 * 60_000;

/** As root: checks its own copy, that nobody else can change. */
export const INSTALL_SCRIPT = `set -e
folder=$(mktemp -d -p /var/tmp backini.XXXXXX)
trap 'rm -rf "$folder"' EXIT
chmod 755 "$folder"
cp -- "$1" "$folder/backini.deb"
echo "$2  $folder/backini.deb" | sha256sum -c --status - || {
  echo 'the downloaded file was changed' >&2
  exit 1
}
apt-get -o DPkg::Lock::Timeout=60 install -y "$folder/backini.deb"`;
