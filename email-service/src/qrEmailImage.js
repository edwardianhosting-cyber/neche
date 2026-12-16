const QR_CID = 'neches-order-qr';

export function createQrEmailImage(dataUri) {
  if (!dataUri) return null;
  if (typeof dataUri !== 'string') {
    throw new Error('Receipt QR code must be a PNG data URI');
  }

  const prefix = 'data:image/png;base64,';
  if (!dataUri.startsWith(prefix)) {
    throw new Error('Receipt QR code must be a PNG data URI');
  }

  const base64 = dataUri.slice(prefix.length);
  const content = Buffer.from(base64, 'base64');
  if (!base64 || content.toString('base64') !== base64) {
    throw new Error('Receipt QR code contains invalid base64 data');
  }

  return {
    src: `cid:${QR_CID}`,
    attachment: {
      filename: 'order-confirmation-qr.png',
      content,
      contentType: 'image/png',
      cid: QR_CID,
    },
  };
}
