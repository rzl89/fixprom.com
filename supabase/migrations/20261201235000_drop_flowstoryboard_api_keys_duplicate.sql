-- The dedicated FlowStoryboard key table was empty and duplicated public.api_keys.
-- FlowStoryboard Pro now verifies the existing Developer Tools fxp_ key through
-- /api/manage-apikey?action=verify_server, so this table is no longer needed.
DROP TABLE IF EXISTS public.flowstoryboard_api_keys;
