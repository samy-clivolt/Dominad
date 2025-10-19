-- Script de nettoyage des ads existantes
-- À exécuter pour corriger les données déjà en base

-- 1. Identifier les variations avec des headlines invalides
SELECT COUNT(*) as invalid_variations_count
FROM ad_variations
WHERE headline = 'Untitled Ad'
   OR headline = ''
   OR headline IS NULL;

-- 2. Identifier les creatives IMAGE qui pourraient avoir des problèmes d'image
SELECT
    ac.id,
    ac.format,
    ac.preview_url,
    av.id as variation_id,
    av.headline,
    av.image_url
FROM ad_creatives ac
JOIN ad_variations av ON av.creative_id = ac.id
WHERE ac.format = 'IMAGE'
  AND (av.image_url IS NULL OR av.image_url = '');

-- 3. SUPPRIMER les variations sans headline valide (ACTION DESTRUCTIVE)
-- ATTENTION : Décommentez seulement si vous êtes sûr
-- DELETE FROM ad_variations
-- WHERE headline = 'Untitled Ad'
--    OR headline = ''
--    OR headline IS NULL;

-- 4. SUPPRIMER les creatives qui n'ont plus de variations après le nettoyage
-- ATTENTION : Décommentez seulement si vous êtes sûr
-- DELETE FROM ad_creatives
-- WHERE id NOT IN (SELECT DISTINCT creative_id FROM ad_variations);

-- 5. Statistiques après nettoyage
SELECT
    'Total Creatives' as metric,
    COUNT(*) as count
FROM ad_creatives
UNION ALL
SELECT
    'Total Variations' as metric,
    COUNT(*) as count
FROM ad_variations
UNION ALL
SELECT
    'IMAGE Ads without imageUrl' as metric,
    COUNT(*) as count
FROM ad_creatives ac
JOIN ad_variations av ON av.creative_id = ac.id
WHERE ac.format = 'IMAGE'
  AND (av.image_url IS NULL OR av.image_url = '');