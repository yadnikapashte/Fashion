import requests, json

SUPABASE_URL = 'https://loxvtjszdvvsoscoxxsc.supabase.co'
SUPABASE_KEY = 'sb_publishable_m-M_fwIfJd2EDyDxf6U2lw_zj95rHpI'

headers = {
    'apikey': SUPABASE_KEY,
    'Authorization': f'Bearer {SUPABASE_KEY}',
    'Content-Type': 'application/json'
}

email = 'testuser12345444@fastfashion.com'
password = 'TestPassword123!'

print('1. Signing up...')
res = requests.post(f'{SUPABASE_URL}/auth/v1/signup', headers=headers, json={'email': email, 'password': password})
print(res.status_code)
print(res.text)

print('\n2. Signing in...')
res = requests.post(f'{SUPABASE_URL}/auth/v1/token?grant_type=password', headers=headers, json={'email': email, 'password': password})
print(res.status_code)
print(res.text)
