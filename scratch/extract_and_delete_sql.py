import re

with open('import_kareli_mosques.sql', 'r', encoding='utf-8') as f:
    lines = f.readlines()

names = []
for line in lines:
    m = re.search(r"VALUES \('(.+?)', '", line)
    if m:
        # unescape double single-quotes if present
        raw_name = m.group(1).replace("''", "'")
        names.append(raw_name)

print(f"Total names extracted: {len(names)}")

sql_content = "-- SQL script to remove the 50 added Kareli mosques from Supabase\n"
sql_content += "-- Note: ON DELETE CASCADE will automatically remove associated entries in prayers and facilities tables.\n\n"
sql_content += "DELETE FROM public.mosques\nWHERE name IN (\n"

for i, name in enumerate(names):
    escaped_name = name.replace("'", "''")
    comma = "," if i < len(names) - 1 else ""
    sql_content += f"  '{escaped_name}'{comma}\n"

sql_content += ");\n"

with open('delete_50_mosques.sql', 'w', encoding='utf-8') as f:
    f.write(sql_content)

print("Updated delete_50_mosques.sql successfully!")
