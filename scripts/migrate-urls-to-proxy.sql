-- Migration script to update image URLs to use proxy endpoint
-- This updates existing URLs from CORS-restricted domains to use our proxy

-- First, let's check what we're about to update
SELECT
  COUNT(*) as urls_to_update,
  'tpc.googlesyndication.com' as domain
FROM ad_variations
WHERE image_url LIKE '%tpc.googlesyndication.com%'
  AND image_url NOT LIKE '/api/proxy-image%'

UNION ALL

SELECT
  COUNT(*) as urls_to_update,
  'encrypted-tbn (Google)' as domain
FROM ad_variations
WHERE image_url LIKE '%encrypted-tbn%'
  AND image_url NOT LIKE '/api/proxy-image%'

UNION ALL

SELECT
  COUNT(*) as urls_to_update,
  'api.apify.com' as domain
FROM ad_variations
WHERE image_url LIKE '%api.apify.com%'
  AND image_url NOT LIKE '/api/proxy-image%';

-- Create a backup table (just in case)
CREATE TABLE IF NOT EXISTS ad_variations_backup_urls AS
SELECT id, image_url, NOW() as backup_date
FROM ad_variations
WHERE image_url IS NOT NULL;

-- Update Google TPC URLs to use proxy
UPDATE ad_variations
SET image_url = '/api/proxy-image?url=' ||
  REPLACE(
    REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(image_url, '%', '%25'),  -- Encode % first
          '&', '%26'
        ),
        '=', '%3D'
      ),
      '?', '%3F'
    ),
    '#', '%23'
  )
WHERE image_url LIKE '%tpc.googlesyndication.com%'
  AND image_url NOT LIKE '/api/proxy-image%';

-- Update Google encrypted-tbn URLs to use proxy
UPDATE ad_variations
SET image_url = '/api/proxy-image?url=' ||
  REPLACE(
    REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(image_url, '%', '%25'),  -- Encode % first
          '&', '%26'
        ),
        '=', '%3D'
      ),
      '?', '%3F'
    ),
    '#', '%23'
  )
WHERE image_url LIKE '%encrypted-tbn%'
  AND image_url NOT LIKE '/api/proxy-image%';

-- Update Apify URLs to use proxy
UPDATE ad_variations
SET image_url = '/api/proxy-image?url=' ||
  REPLACE(
    REPLACE(
      REPLACE(
        REPLACE(
          REPLACE(image_url, '%', '%25'),  -- Encode % first
          '&', '%26'
        ),
        '=', '%3D'
      ),
      '?', '%3F'
    ),
    '#', '%23'
  )
WHERE image_url LIKE '%api.apify.com%'
  AND image_url NOT LIKE '/api/proxy-image%';

-- Verify the results
SELECT
  COUNT(*) as total,
  COUNT(CASE WHEN image_url IS NOT NULL THEN 1 END) as with_image,
  COUNT(CASE WHEN image_url LIKE '/api/proxy-image%' THEN 1 END) as proxied,
  COUNT(CASE WHEN image_url LIKE '%tpc.googlesyndication%' THEN 1 END) as google_tpc,
  COUNT(CASE WHEN image_url LIKE '%encrypted-tbn%' THEN 1 END) as google_encrypted,
  COUNT(CASE WHEN image_url LIKE '%api.apify.com%' THEN 1 END) as apify
FROM ad_variations;

-- Show a sample of the updated URLs
SELECT
  id,
  SUBSTRING(image_url, 1, 100) as image_url_preview
FROM ad_variations
WHERE image_url LIKE '/api/proxy-image%'
LIMIT 5;