export async function uploadToCloudinary(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!)
  
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  )
  
  if (!response.ok) {
    throw new Error('Failed to upload image to Cloudinary')
  }
  
  const data = await response.json()
  return data.secure_url
}

export function getCloudinaryImageUrl(publicId: string, options?: {
  width?: number
  height?: number
  crop?: string
  quality?: string
}): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const transformations: string[] = []
  
  if (options?.width) transformations.push(`w_${options.width}`)
  if (options?.height) transformations.push(`h_${options.height}`)
  if (options?.crop) transformations.push(`c_${options.crop}`)
  if (options?.quality) transformations.push(`q_${options.quality}`)
  
  const transformation = transformations.length > 0 ? `${transformations.join(',')}/` : ''
  
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformation}${publicId}`
}

export async function deleteFromCloudinary(publicId: string): Promise<void> {
  // This requires a server-side API route since it needs your API secret
  const response = await fetch('/api/cloudinary/delete', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ publicId }),
  })
  
  if (!response.ok) {
    throw new Error('Failed to delete image from Cloudinary')
  }
}