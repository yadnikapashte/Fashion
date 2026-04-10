import requests
import random
import string
import json

SUPABASE_URL = 'https://loxvtjszdvvsoscoxxsc.supabase.co'
SUPABASE_KEY = 'sb_publishable_m-M_fwIfJd2EDyDxf6U2lw_zj95rHpI'

headers = {
    'apikey': SUPABASE_KEY,
    'Authorization': f'Bearer {SUPABASE_KEY}',
    'Content-Type': 'application/json'
}

email = 'test' + ''.join(random.choices(string.ascii_lowercase + string.digits, k=10)) + '@fastfashion.com'
password = 'TestPassword123!'

print('Testing with metadata...')
payload = {
    'email': email,
    'password': password,
    'data': {
        'full_name': 'Test User',
        'phone_number': '1234567890'
    }
}
res1 = requests.post(f'{SUPABASE_URL}/auth/v1/signup', headers=headers, json=payload)
print('SIGNUP STATUS:', res1.status_code)
print('SIGNUP RESPONSE:', res1.text)

res2 = requests.post(f'{SUPABASE_URL}/auth/v1/token?grant_type=password', headers=headers, json={'email': email, 'password': password})
print('LOGIN STATUS:', res2.status_code)
print('LOGIN RESPONSE:', res2.text)
