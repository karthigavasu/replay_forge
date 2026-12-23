export function validateInvestigationInput(reportValue, websiteValue, repositoryValue) {
  const report = typeof reportValue === 'string' ? reportValue.trim() : '';
  const websiteUrl = typeof websiteValue === 'string' ? websiteValue.trim() : '';
  const repositoryText = typeof repositoryValue === 'string' ? repositoryValue.trim() : '';
  const repositoryUrl = repositoryText || null;

  if (!report) throw new Error('Enter a bug description before starting the investigation.');

  let website;
  try { website = new URL(websiteUrl); } catch { throw new Error('Enter a valid website URL.'); }
  if (!['http:', 'https:'].includes(website.protocol) || website.username || website.password) {
    throw new Error('Enter a valid http:// or https:// website URL.');
  }

  if (repositoryUrl) {
    try {
      const repository = new URL(repositoryUrl);
      const path = repository.pathname.split('/').filter(Boolean);
      if (repository.protocol !== 'https:' || repository.hostname.toLowerCase() !== 'github.com'
        || repository.username || repository.password || repository.search || repository.hash || path.length !== 2
        || path.some(part => !/^[A-Za-z0-9_.-]+$/.test(part))) throw new Error();
    } catch {
      throw new Error('Enter a valid https://github.com/owner/repository URL.');
    }
  }

  return { report, websiteUrl: website.href, repositoryUrl };
}
