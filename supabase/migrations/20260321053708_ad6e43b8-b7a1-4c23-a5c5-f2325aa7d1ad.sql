UPDATE subscription_data SET subscribed = true, product_id = 'prod_Tta1SjbGOkMC9Y', subscription_end = '2099-12-31T23:59:59+00', updated_at = now() WHERE user_id = '5b881678-931f-423e-9c6b-4816d3d39081';

INSERT INTO subscription_data (user_id, subscribed, product_id, subscription_end) SELECT '5b881678-931f-423e-9c6b-4816d3d39081', true, 'prod_Tta1SjbGOkMC9Y', '2099-12-31T23:59:59+00' WHERE NOT EXISTS (SELECT 1 FROM subscription_data WHERE user_id = '5b881678-931f-423e-9c6b-4816d3d39081');

UPDATE profiles SET credits = 100, updated_at = now() WHERE id = '5b881678-931f-423e-9c6b-4816d3d39081';