const env = require('./env');

function isRealValue(val) {
  if (!val) return false;
  const s = String(val).trim();
  return (
    s.length > 0 &&
    !s.startsWith('replace-with-') &&
    s !== 'smtp.example.com'
  );
}

const integrationConfig = {
  email: {
    ...env.email,
    isConfigured:
      isRealValue(env.email.host) &&
      isRealValue(env.email.user) &&
      isRealValue(env.email.pass),
  },
  whatsapp: {
    ...env.whatsapp,
    isConfigured:
      isRealValue(env.whatsapp.phoneNumberId) &&
      isRealValue(env.whatsapp.accessToken),
  },
};

module.exports = integrationConfig;
