-- Optional, after demo-data.sql. Never overwrite an existing rating.
INSERT INTO service_reviews(service_request_id, rating, comment, is_demo)
SELECT MIN(r.id), seed.score, seed.note, TRUE
FROM (
  SELECT 'DEMO-SM-2026-007' serial, 5 score, 'Batarya artık günü rahat çıkarıyor. Teşekkürler!' note,
    'Telefonun bataryası kısa sürede tükeniyor ve bekleme sırasında olağandışı güç kaybı yaşanıyor.' issue
  UNION ALL SELECT 'DEMO-SM-2026-008', 3, 'Tabletim açılıyor ama teslim süresi beklediğimden uzundu.',
    'Tablet açılış sırasında hata veriyor ve başlangıç ekranında uzun süre takılı kalıyor.'
  UNION ALL SELECT 'DEMO-SM-2026-001', 4, 'Bilgisayar hızlandı. İşlem öncesinde daha sık bilgi almak isterdim.',
    'Bilgisayar normalden yavaş çalışıyor; uygulamalar açılırken uzun süre bekliyor.'
) seed
JOIN devices d ON d.serial_number=seed.serial
JOIN users u ON u.id=d.owner_user_id AND u.email='kullanici@servis.local'
JOIN service_requests r ON r.device_id=d.id AND r.issue_description=seed.issue AND r.status='TAMAMLANDI'
JOIN users t ON t.id=r.technician_id AND t.email='teknisyen@servis.local'
GROUP BY seed.serial, seed.score, seed.note
HAVING COUNT(*)=1 AND MIN(r.id) NOT IN (SELECT service_request_id FROM service_reviews);
