import { InternalServerErrorException } from '@nestjs/common';
import { v2 as cloudinary, UploadApiResponse, UploadApiOptions } from 'cloudinary';

let configured = false;

function configureCloudinary() {
  if (configured) return;

  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (!cloudinaryUrl) {
    throw new InternalServerErrorException('File uploads are not configured');
  }

  try {
    const parsed = new URL(cloudinaryUrl);
    if (parsed.protocol !== 'cloudinary:' || !parsed.hostname || !parsed.username || !parsed.password) {
      throw new Error('Invalid Cloudinary URL');
    }
    cloudinary.config({
      cloud_name: parsed.hostname,
      api_key: decodeURIComponent(parsed.username),
      api_secret: decodeURIComponent(parsed.password),
      secure: true,
    });
    configured = true;
  } catch {
    throw new InternalServerErrorException('Cloudinary configuration is invalid');
  }
}

export function uploadBuffer(
  buffer: Buffer,
  options: UploadApiOptions,
): Promise<UploadApiResponse> {
  configureCloudinary();
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error || !result) {
        reject(new InternalServerErrorException('File upload failed'));
        return;
      }
      resolve(result);
    });
    stream.on('error', () => reject(new InternalServerErrorException('File upload failed')));
    stream.end(buffer);
  });
}

