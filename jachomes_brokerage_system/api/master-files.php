<?php
require_once __DIR__ . "/common.php";

class MasterFiles
{
    private function definitions()
    {
        return [
            'roles' => [
                'label' => 'Roles', 'description' => 'Staff access roles and permissions.', 'table' => 'role', 'idColumn' => 'role_id',
                'columns' => [['key'=>'role_name','label'=>'Role'], ['key'=>'role_description','label'=>'Description']],
                'select' => "SELECT role_id AS id, role_name, role_description FROM public.role ORDER BY role_name",
                'fields' => [
                    'role_name'=>['label'=>'Role name','type'=>'text','required'=>true,'max'=>50],
                    'role_description'=>['label'=>'Description','type'=>'textarea','max'=>255],
                ],
            ],
            'accounts' => [
                'label' => 'Staff accounts', 'description' => 'Login accounts and staff access.', 'table' => 'user_account', 'idColumn' => 'user_id', 'softDelete' => ['account_status'=>'inactive'],
                'columns' => [['key'=>'username','label'=>'Username'], ['key'=>'full_name','label'=>'Name'], ['key'=>'email','label'=>'Email'], ['key'=>'role_name','label'=>'Role'], ['key'=>'account_status','label'=>'Status']],
                'select' => "SELECT u.user_id AS id, u.role_id, u.username, u.email, u.first_name, u.middle_name, u.last_name, u.phone_number, u.address, u.account_status, r.role_name, TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS full_name FROM public.user_account u JOIN public.role r ON r.role_id = u.role_id ORDER BY u.last_name, u.first_name",
                'fields' => [
                    'role_id'=>['label'=>'Role','type'=>'select','required'=>true,'options'=>'roles'],
                    'username'=>['label'=>'Username','type'=>'text','required'=>true,'max'=>100],
                    'email'=>['label'=>'Email','type'=>'email','required'=>true,'max'=>255],
                    'first_name'=>['label'=>'First name','type'=>'text','required'=>true,'max'=>100],
                    'middle_name'=>['label'=>'Middle name','type'=>'text','max'=>100],
                    'last_name'=>['label'=>'Last name','type'=>'text','required'=>true,'max'=>100],
                    'phone_number'=>['label'=>'Phone number','type'=>'text','max'=>30],
                    'address'=>['label'=>'Address','type'=>'textarea','max'=>500],
                    'account_status'=>['label'=>'Status','type'=>'select','required'=>true,'choices'=>[['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                    'password'=>['label'=>'Password','type'=>'password','required'=>true,'virtual'=>true,'max'=>255],
                ],
            ],
            'agents' => [
                'label' => 'Sales agents', 'description' => 'Agent profiles, teams, and ranks.', 'table' => 'agent', 'idColumn' => 'agent_id', 'softDelete' => ['agent_status'=>'inactive'],
                'columns' => [['key'=>'agent_code','label'=>'Agent code'], ['key'=>'agent_name','label'=>'Agent'], ['key'=>'agent_status','label'=>'Status'], ['key'=>'team_name','label'=>'Team'], ['key'=>'position_name','label'=>'Position']],
                'select' => "SELECT a.agent_id AS id, a.user_id, a.agent_code, a.agent_status, a.position_name, a.position_rank, a.position_rank_id, a.team_id, a.recruited_by_agent_id, a.recruitment_date, a.date_joined, a.commission_share_rate, a.specialization, a.prc_accreditation_no, a.dhsud_registration_no, a.bio, a.achievements, TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS agent_name, t.team_name FROM public.agent a JOIN public.user_account u ON u.user_id=a.user_id LEFT JOIN public.team t ON t.team_id=a.team_id ORDER BY u.last_name, u.first_name",
                'fields' => [
                    'user_id'=>['label'=>'Linked staff account','type'=>'select','required'=>true,'options'=>'agent-accounts'],
                    'agent_code'=>['label'=>'Agent code','type'=>'text','required'=>true,'max'=>50],
                    'agent_status'=>['label'=>'Status','type'=>'select','required'=>true,'choices'=>[['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                    'team_id'=>['label'=>'Team','type'=>'select','options'=>'teams'],
                    'position_rank_id'=>['label'=>'Position rank','type'=>'select','options'=>'position-ranks'],
                    'position_name'=>['label'=>'Position name','type'=>'text','max'=>100],
                    'position_rank'=>['label'=>'Rank number','type'=>'number','min'=>1,'step'=>'1'],
                    'commission_share_rate'=>['label'=>'Commission share rate (%)','type'=>'number','min'=>0,'max'=>100,'step'=>'0.0001'],
                    'recruited_by_agent_id'=>['label'=>'Recruited by','type'=>'select','options'=>'agents'],
                    'recruitment_date'=>['label'=>'Recruitment date','type'=>'date'],
                    'date_joined'=>['label'=>'Date joined','type'=>'date'],
                    'specialization'=>['label'=>'Specialization','type'=>'text','max'=>100],
                    'prc_accreditation_no'=>['label'=>'PRC accreditation number','type'=>'text','max'=>50],
                    'dhsud_registration_no'=>['label'=>'DHSUD registration number','type'=>'text','max'=>50],
                    'bio'=>['label'=>'Biography','type'=>'textarea'],
                    'achievements'=>['label'=>'Achievements','type'=>'textarea'],
                ],
            ],
            'buyers' => [
                'label' => 'Buyers', 'description' => 'Buyer contact and profile records.', 'table' => 'buyer', 'idColumn' => 'buyer_id', 'softDelete' => ['buyer_status'=>'inactive'],
                'columns' => [['key'=>'buyer_name','label'=>'Buyer'], ['key'=>'email','label'=>'Email'], ['key'=>'phone_number','label'=>'Contact number'], ['key'=>'facebook_name','label'=>'Facebook name'], ['key'=>'buyer_status','label'=>'Status']],
                'select' => "SELECT buyer_id AS id, user_id, buyer_name, buyer_status, email, phone_number, address, date_of_birth, occupation, facebook_name FROM public.buyer ORDER BY buyer_name",
                'fields' => [
                    'buyer_name'=>['label'=>'Buyer name','type'=>'text','required'=>true,'max'=>200],
                    'buyer_status'=>['label'=>'Status','type'=>'select','choices'=>[['value'=>'prospect','label'=>'Prospect'],['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                    'email'=>['label'=>'Email','type'=>'email','max'=>255],
                    'phone_number'=>['label'=>'Phone number','type'=>'text','max'=>30],
                    'facebook_name'=>['label'=>'Facebook name','type'=>'text','max'=>255],
                    'address'=>['label'=>'Address','type'=>'textarea','max'=>500],
                    'date_of_birth'=>['label'=>'Date of birth','type'=>'date'],
                    'occupation'=>['label'=>'Occupation','type'=>'text','max'=>150],
                ],
            ],
            'owners' => [
                'label' => 'Property owners', 'description' => 'Seller and property-owner contact records.', 'table' => 'owner', 'idColumn' => 'owner_id',
                'columns' => [['key'=>'owner_name','label'=>'Owner'], ['key'=>'owner_type','label'=>'Owner type'], ['key'=>'contact_person','label'=>'Contact person'], ['key'=>'contact_number','label'=>'Contact number'], ['key'=>'email','label'=>'Email']],
                'select' => "SELECT owner_id AS id, owner_type, owner_name, contact_person, contact_number, email, address FROM public.owner ORDER BY owner_name",
                'fields' => [
                    'owner_type'=>['label'=>'Owner type','type'=>'select','required'=>true,'choices'=>[['value'=>'individual','label'=>'Individual / non-developer'],['value'=>'developer','label'=>'Developer / company']]],
                    'owner_name'=>['label'=>'Owner name','type'=>'text','required'=>true,'max'=>200],
                    'contact_person'=>['label'=>'Contact person','type'=>'text','max'=>150],
                    'contact_number'=>['label'=>'Contact number','type'=>'text','max'=>30],
                    'email'=>['label'=>'Email','type'=>'email','max'=>255],
                    'address'=>['label'=>'Address','type'=>'textarea','max'=>500],
                ],
            ],
            'developers' => [
                'label' => 'Developers', 'description' => 'Developer companies and contact details.', 'table' => 'developer', 'idColumn' => 'developer_id', 'softDelete' => ['developer_status'=>'inactive'],
                'columns' => [['key'=>'developer_name','label'=>'Developer'], ['key'=>'contact_person','label'=>'Contact person'], ['key'=>'contact_number','label'=>'Contact number'], ['key'=>'email','label'=>'Email'], ['key'=>'developer_status','label'=>'Status']],
                'select' => "SELECT developer_id AS id, developer_name, tax_identification_no, contact_person, contact_number, email, office_address, developer_status FROM public.developer ORDER BY developer_name",
                'fields' => [
                    'developer_name'=>['label'=>'Developer name','type'=>'text','required'=>true,'max'=>150],
                    'tax_identification_no'=>['label'=>'Tax identification number','type'=>'text','max'=>50],
                    'contact_person'=>['label'=>'Contact person','type'=>'text','max'=>150],
                    'contact_number'=>['label'=>'Contact number','type'=>'text','max'=>30],
                    'email'=>['label'=>'Email','type'=>'email','max'=>150],
                    'office_address'=>['label'=>'Office address','type'=>'textarea','max'=>255],
                    'developer_status'=>['label'=>'Status','type'=>'select','required'=>true,'choices'=>[['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                ],
            ],
            'projects' => [
                'label' => 'Projects', 'description' => 'Developer projects and locations.', 'table' => 'project', 'idColumn' => 'project_id', 'softDelete' => ['project_status'=>'inactive'],
                'columns' => [['key'=>'project_code','label'=>'Project code'], ['key'=>'project_name','label'=>'Project'], ['key'=>'developer_name','label'=>'Developer'], ['key'=>'project_status','label'=>'Status']],
                'select' => "SELECT p.project_id AS id, p.developer_id, p.project_name, p.project_code, p.project_address, p.project_status, d.developer_name FROM public.project p JOIN public.developer d ON d.developer_id=p.developer_id ORDER BY p.project_name",
                'fields' => [
                    'developer_id'=>['label'=>'Developer','type'=>'select','required'=>true,'options'=>'developers'],
                    'project_name'=>['label'=>'Project name','type'=>'text','required'=>true,'max'=>200],
                    'project_code'=>['label'=>'Project code','type'=>'text','required'=>true,'max'=>50],
                    'project_address'=>['label'=>'Project address','type'=>'textarea','max'=>500],
                    'project_status'=>['label'=>'Status','type'=>'select','required'=>true,'choices'=>[['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                ],
            ],
            'properties' => [
                'label' => 'Properties', 'description' => 'Property inventory, assignments, and listing details.', 'table' => 'property', 'idColumn' => 'property_id', 'softDelete' => ['property_status'=>'inactive'],
                'columns' => [['key'=>'property_code','label'=>'Property code'], ['key'=>'property_name','label'=>'Property'], ['key'=>'project_name','label'=>'Project'], ['key'=>'assigned_agent_name','label'=>'Assigned agent'], ['key'=>'list_price','label'=>'List price'], ['key'=>'property_status','label'=>'Status']],
                'select' => "SELECT p.property_id AS id, p.property_code, p.project_id, p.property_type, p.property_title, p.description, p.unit_name, p.street_address, p.barangay, p.city_municipality, p.province, p.lot_area, p.floor_area, p.bedrooms, p.bathrooms, p.parking_spaces, p.list_price, p.property_status, p.approval_status, p.assigned_agent_id, p.date_listed, p.property_name, p.city, pr.project_name, TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS assigned_agent_name FROM public.property p LEFT JOIN public.project pr ON pr.project_id=p.project_id LEFT JOIN public.agent a ON a.agent_id=p.assigned_agent_id LEFT JOIN public.user_account u ON u.user_id=a.user_id ORDER BY p.property_name",
                'fields' => [
                    'property_code'=>['label'=>'Property code','type'=>'text','required'=>true,'max'=>50],
                    'property_name'=>['label'=>'Property name','type'=>'text','required'=>true,'max'=>200],
                    'property_type'=>['label'=>'Property type','type'=>'text','required'=>true,'max'=>80],
                    'property_title'=>['label'=>'Property title','type'=>'text','required'=>true,'max'=>200],
                    'project_id'=>['label'=>'Project','type'=>'select','options'=>'projects'],
                    'unit_name'=>['label'=>'Unit name','type'=>'text','max'=>100],
                    'description'=>['label'=>'Description','type'=>'textarea'],
                    'street_address'=>['label'=>'Street address','type'=>'text','max'=>255],
                    'barangay'=>['label'=>'Barangay','type'=>'text','max'=>100],
                    'city_municipality'=>['label'=>'City / municipality','type'=>'text','max'=>100],
                    'city'=>['label'=>'City','type'=>'text','max'=>100],
                    'province'=>['label'=>'Province','type'=>'text','max'=>100],
                    'lot_area'=>['label'=>'Lot area (sqm)','type'=>'number','min'=>0,'step'=>'0.01'],
                    'floor_area'=>['label'=>'Floor area (sqm)','type'=>'number','min'=>0,'step'=>'0.01'],
                    'bedrooms'=>['label'=>'Bedrooms','type'=>'number','min'=>0,'step'=>'1'],
                    'bathrooms'=>['label'=>'Bathrooms','type'=>'number','min'=>0,'step'=>'1'],
                    'parking_spaces'=>['label'=>'Parking spaces','type'=>'number','min'=>0,'step'=>'1'],
                    'list_price'=>['label'=>'List price (PHP)','type'=>'number','required'=>true,'min'=>0,'step'=>'0.01'],
                    'property_status'=>['label'=>'Listing status','type'=>'select','required'=>true,'choices'=>[['value'=>'available','label'=>'Available'],['value'=>'reserved','label'=>'Reserved'],['value'=>'sold','label'=>'Sold'],['value'=>'inactive','label'=>'Inactive']]],
                    'approval_status'=>['label'=>'Approval status','type'=>'select','required'=>true,'choices'=>[['value'=>'pending_review','label'=>'Pending review'],['value'=>'approved','label'=>'Approved'],['value'=>'rejected','label'=>'Rejected']]],
                    'assigned_agent_id'=>['label'=>'Assigned sales agent','type'=>'select','options'=>'agents'],
                    'date_listed'=>['label'=>'Date listed','type'=>'date'],
                ],
            ],
            'teams' => [
                'label' => 'Teams', 'description' => 'Sales and brokerage teams.', 'table' => 'team', 'idColumn' => 'team_id', 'softDelete' => ['team_status'=>'inactive'],
                'columns' => [['key'=>'team_name','label'=>'Team'], ['key'=>'team_description','label'=>'Description'], ['key'=>'team_status','label'=>'Status']],
                'select' => "SELECT team_id AS id, team_name, team_description, team_status FROM public.team ORDER BY team_name",
                'fields' => [
                    'team_name'=>['label'=>'Team name','type'=>'text','required'=>true,'max'=>100],
                    'team_description'=>['label'=>'Description','type'=>'textarea'],
                    'team_status'=>['label'=>'Status','type'=>'select','required'=>true,'choices'=>[['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                ],
            ],
            'position-ranks' => [
                'label' => 'Position ranks', 'description' => 'Agent ranks and default commission rates.', 'table' => 'position_rank', 'idColumn' => 'position_rank_id', 'softDelete' => ['is_active'=>false],
                'columns' => [['key'=>'position_name','label'=>'Position'], ['key'=>'commission_rate','label'=>'Commission rate (%)'], ['key'=>'is_active','label'=>'Active']],
                'select' => "SELECT position_rank_id AS id, position_name, commission_rate, is_active FROM public.position_rank ORDER BY position_rank, position_name",
                'fields' => [
                    'position_name'=>['label'=>'Position name','type'=>'text','required'=>true,'max'=>100],
                    'commission_rate'=>['label'=>'Commission rate (%)','type'=>'number','required'=>true,'min'=>0,'max'=>100,'step'=>'0.0001'],
                    'is_active'=>['label'=>'Active','type'=>'checkbox','default'=>true],
                ],
            ],
            'commission-rates' => [
                'label' => 'Commission rates', 'description' => 'Effective commission rules by transaction type.', 'table' => 'commission_rate', 'idColumn' => 'commission_rate_id',
                'columns' => [['key'=>'transaction_type','label'=>'Transaction type'], ['key'=>'rate_percent','label'=>'Rate (%)'], ['key'=>'effective_from','label'=>'Effective from'], ['key'=>'effective_to','label'=>'Effective to']],
                'select' => "SELECT commission_rate_id AS id, transaction_type, rate_percent, effective_from, effective_to FROM public.commission_rate ORDER BY effective_from DESC, commission_rate_id DESC",
                'fields' => [
                    'transaction_type'=>['label'=>'Transaction type','type'=>'text','required'=>true,'max'=>50],
                    'rate_percent'=>['label'=>'Rate (%)','type'=>'number','required'=>true,'min'=>0,'max'=>100,'step'=>'0.0001'],
                    'effective_from'=>['label'=>'Effective from','type'=>'date','required'=>true],
                    'effective_to'=>['label'=>'Effective to','type'=>'date'],
                ],
            ],
            'recruitment-requirements' => [
                'label' => 'Recruitment requirements', 'description' => 'Documents and conditions for agent applications.', 'table' => 'recruitment_requirement', 'idColumn' => 'recruitment_requirement_id',
                'columns' => [['key'=>'requirement_name','label'=>'Requirement'], ['key'=>'is_mandatory','label'=>'Mandatory']],
                'select' => "SELECT recruitment_requirement_id AS id, requirement_name, is_mandatory FROM public.recruitment_requirement ORDER BY requirement_name",
                'fields' => [
                    'requirement_name'=>['label'=>'Requirement name','type'=>'text','required'=>true,'max'=>150],
                    'is_mandatory'=>['label'=>'Mandatory','type'=>'checkbox'],
                ],
            ],
            'staff' => [
                'label' => 'Staff profiles', 'description' => 'Employee numbers, departments, and employment details.', 'table' => 'staff', 'idColumn' => 'staff_id', 'softDelete' => ['employment_status'=>'inactive'],
                'columns' => [['key'=>'employee_no','label'=>'Employee no.'], ['key'=>'staff_name','label'=>'Staff member'], ['key'=>'designation','label'=>'Designation'], ['key'=>'department','label'=>'Department'], ['key'=>'employment_status','label'=>'Status']],
                'select' => "SELECT s.staff_id AS id, s.user_id, s.employee_no, s.designation, s.department, s.date_hired, s.employment_status, TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS staff_name FROM public.staff s JOIN public.user_account u ON u.user_id=s.user_id ORDER BY u.last_name, u.first_name",
                'fields' => [
                    'user_id'=>['label'=>'Staff account','type'=>'select','required'=>true,'options'=>'accounts'],
                    'employee_no'=>['label'=>'Employee number','type'=>'text','required'=>true,'max'=>20],
                    'designation'=>['label'=>'Designation','type'=>'text','max'=>100],
                    'department'=>['label'=>'Department','type'=>'text','max'=>100],
                    'date_hired'=>['label'=>'Date hired','type'=>'date'],
                    'employment_status'=>['label'=>'Employment status','type'=>'select','required'=>true,'choices'=>[['value'=>'active','label'=>'Active'],['value'=>'inactive','label'=>'Inactive']]],
                ],
            ],
        ];
    }

    private function definition($key)
    {
        $definitions = $this->definitions();
        if (!isset($definitions[$key])) jsonError('That master file is not available.', 404);
        return $definitions[$key];
    }

    private function requireBrokerConnection()
    {
        include __DIR__ . '/connection-pdo.php';
        requireBroker($conn);
        return $conn;
    }

    private function getOptions($conn)
    {
        $sources = [
            'roles' => "SELECT role_id AS id, role_name AS label FROM public.role ORDER BY role_name",
            'accounts' => "SELECT u.user_id AS id, CONCAT(u.first_name, ' ', u.last_name, ' — ', r.role_name) AS label FROM public.user_account u JOIN public.role r ON r.role_id=u.role_id ORDER BY u.last_name, u.first_name",
            'agent-accounts' => "SELECT u.user_id AS id, CONCAT(u.first_name, ' ', u.last_name, ' — ', r.role_name) AS label FROM public.user_account u JOIN public.role r ON r.role_id=u.role_id WHERE LOWER(u.account_status)='active' AND (LOWER(r.role_name) IN ('administrator','admin','broker','broker administrator') OR (LOWER(r.role_name) LIKE '%sales%' AND LOWER(r.role_name) LIKE '%agent%')) ORDER BY u.last_name, u.first_name",
            'agents' => "SELECT a.agent_id AS id, CONCAT(u.first_name, ' ', u.last_name, ' — ', a.agent_code, CASE WHEN LOWER(a.agent_status)='active' THEN '' ELSE ' (inactive)' END) AS label FROM public.agent a JOIN public.user_account u ON u.user_id=a.user_id ORDER BY u.last_name, u.first_name",
            'teams' => "SELECT team_id AS id, CONCAT(team_name, CASE WHEN LOWER(team_status)='active' THEN '' ELSE ' (inactive)' END) AS label FROM public.team ORDER BY team_name",
            'position-ranks' => "SELECT position_rank_id AS id, CONCAT(position_name, CASE WHEN is_active THEN '' ELSE ' (inactive)' END) AS label FROM public.position_rank ORDER BY position_rank, position_name",
            'developers' => "SELECT developer_id AS id, CONCAT(developer_name, CASE WHEN LOWER(developer_status)='active' THEN '' ELSE ' (inactive)' END) AS label FROM public.developer ORDER BY developer_name",
            'projects' => "SELECT project_id AS id, CONCAT(project_name, CASE WHEN LOWER(project_status)='active' THEN '' ELSE ' (inactive)' END) AS label FROM public.project ORDER BY project_name",
        ];
        $result = [];
        foreach ($sources as $key => $sql) $result[$key] = $conn->query($sql)->fetchAll(PDO::FETCH_ASSOC);
        return $result;
    }

    function getMasterFileNames()
    {
        $conn = $this->requireBrokerConnection();
        $items = [];
        foreach ($this->definitions() as $key => $definition) {
            $items[] = ['key'=>$key, 'label'=>$definition['label'], 'description'=>$definition['description']];
        }
        return json_encode($items);
    }

    function getMasterFileData($json)
    {
        $conn = $this->requireBrokerConnection();
        $input = json_decode($json, true);
        $key = is_array($input) ? (string)($input['masterKey'] ?? '') : '';
        $definition = $this->definition($key);
        $records = $conn->query($definition['select'])->fetchAll(PDO::FETCH_ASSOC);
        return json_encode([
            'master' => ['key'=>$key, 'label'=>$definition['label'], 'description'=>$definition['description'], 'columns'=>$definition['columns'], 'fields'=>$definition['fields'], 'deactivateInsteadOfDelete'=>isset($definition['softDelete'])],
            'records' => $records,
            'options' => $this->getOptions($conn),
        ]);
    }

    private function normalizeValues($definition, $values, $isUpdate)
    {
        if (!is_array($values)) jsonError('Master file details were not received correctly.', 422);
        $normalized = [];
        foreach ($definition['fields'] as $name => $field) {
            $value = $values[$name] ?? null;
            if (!empty($field['virtual'])) {
                if ($name === 'password') {
                    $value = trim((string)($value ?? ''));
                    if ($value === '' && $isUpdate) continue;
                    if (!empty($field['required']) && $value === '') jsonError('Enter a password for the new staff account.', 422);
                    if ($value !== '' && strlen($value) < 8) jsonError('Passwords must have at least 8 characters.', 422);
                    if ($value !== '' && strlen($value) > (int)$field['max']) jsonError('The password is too long.', 422);
                    $normalized[$name] = $value;
                }
                continue;
            }
            if ($field['type'] === 'checkbox') {
                $normalized[$name] = filter_var($value, FILTER_VALIDATE_BOOLEAN);
                continue;
            }
            if ($field['type'] === 'number') {
                if ($value === null || trim((string)$value) === '') {
                    if (!empty($field['required'])) jsonError('Enter ' . strtolower($field['label']) . '.', 422);
                    $normalized[$name] = null;
                    continue;
                }
                if (!is_numeric($value) || (isset($field['min']) && (float)$value < $field['min']) || (isset($field['max']) && (float)$value > $field['max'])) {
                    jsonError('Enter a valid value for ' . strtolower($field['label']) . '.', 422);
                }
                if (($field['step'] ?? '') === '1' && (float)$value !== floor((float)$value)) jsonError('Enter a whole number for ' . strtolower($field['label']) . '.', 422);
                $normalized[$name] = (string)$value;
                continue;
            }
            $value = trim((string)($value ?? ''));
            if ($value === '') {
                if (!empty($field['required'])) jsonError('Enter ' . strtolower($field['label']) . '.', 422);
                $normalized[$name] = null;
                continue;
            }
            if (isset($field['max']) && strlen($value) > (int)$field['max']) jsonError($field['label'] . ' is too long.', 422);
            if ($field['type'] === 'email' && !filter_var($value, FILTER_VALIDATE_EMAIL)) jsonError('Enter a valid email address.', 422);
            if ($field['type'] === 'date') {
                $date = DateTime::createFromFormat('!Y-m-d', $value);
                if (!$date || $date->format('Y-m-d') !== $value) jsonError('Enter a valid date for ' . strtolower($field['label']) . '.', 422);
            }
            if ($field['type'] === 'select' && isset($field['options']) && !filter_var($value, FILTER_VALIDATE_INT)) jsonError('Choose a valid ' . strtolower($field['label']) . '.', 422);
            if ($field['type'] === 'select' && isset($field['choices'])) {
                $allowedValues = array_map(function ($choice) { return (string)$choice['value']; }, $field['choices']);
                if (!in_array($value, $allowedValues, true)) jsonError('Choose a valid ' . strtolower($field['label']) . '.', 422);
            }
            $normalized[$name] = $value;
        }
        return $normalized;
    }

    private function saveRecord($masterKey, $json, $isUpdate)
    {
        $conn = $this->requireBrokerConnection();
        $input = json_decode($json, true);
        if (!is_array($input)) jsonError('Master file details were not received correctly.', 422);
        $definition = $this->definition((string)($input['masterKey'] ?? $masterKey));
        $id = filter_var($input['recordId'] ?? null, FILTER_VALIDATE_INT);
        if ($isUpdate && (!$id || $id < 1)) jsonError('Choose a valid master record to update.', 422);
        $values = $this->normalizeValues($definition, $input['values'] ?? null, $isUpdate);
        if ($definition['table'] === 'user_account' && !$isUpdate) {
            $values['password_hash'] = password_hash($values['password'], PASSWORD_DEFAULT);
            unset($values['password']);
        } elseif ($definition['table'] === 'user_account' && isset($values['password'])) {
            $values['password_hash'] = password_hash($values['password'], PASSWORD_DEFAULT);
            unset($values['password']);
        } else {
            unset($values['password']);
        }
        if ($definition['table'] === 'property' && !$isUpdate) $values['encoded_by_user_id'] = (int)$_SESSION['user_id'];
        if ($definition['table'] === 'commission_rate' && !$isUpdate) $values['created_by_user_id'] = (int)$_SESSION['user_id'];

        if ($definition['table'] === 'agent' && isset($values['user_id'])) {
            $account = $conn->prepare("SELECT r.role_name, u.account_status FROM public.user_account u JOIN public.role r ON r.role_id=u.role_id WHERE u.user_id=:userId");
            $account->execute([':userId'=>(int)$values['user_id']]);
            $linkedAccount = $account->fetch(PDO::FETCH_ASSOC);
            $roleName = (string)($linkedAccount['role_name'] ?? '');
            if (!$linkedAccount || strtolower((string)$linkedAccount['account_status']) !== 'active' || (!isBrokerRoleName($roleName) && !isSalesAgentRoleName($roleName))) jsonError('Link an active Administrator, Broker, or Sales Agent account to this profile.', 422);
        }
        if ($definition['table'] === 'user_account' && $isUpdate && (int)$id === (int)$_SESSION['user_id']) {
            $requestedRole = (int)($values['role_id'] ?? 0);
            $current = $conn->prepare("SELECT role_id, account_status FROM public.user_account WHERE user_id=:id");
            $current->execute([':id'=>$id]);
            $account = $current->fetch(PDO::FETCH_ASSOC);
            if (!$account || $requestedRole !== (int)$account['role_id'] || strtolower((string)($values['account_status'] ?? '')) !== strtolower((string)$account['account_status'])) {
                jsonError('You cannot change your own role or deactivate your own account.', 409);
            }
        }

        try {
            if ($isUpdate) {
                $sets = [];
                foreach ($values as $column => $value) $sets[] = '"' . str_replace('"', '""', $column) . '" = :' . $column;
                if (!$sets) jsonError('There are no changes to save.', 422);
                $sql = 'UPDATE public."' . $definition['table'] . '" SET ' . implode(', ', $sets);
                if ($definition['table'] === 'user_account') $sql .= ', updated_at=CURRENT_TIMESTAMP, auth_token_version=CASE WHEN :account_status = \'inactive\' THEN auth_token_version + 1 ELSE auth_token_version END';
                $sql .= ' WHERE "' . $definition['idColumn'] . '" = :recordId';
                $stmt = $conn->prepare($sql);
                foreach ($values as $column => $value) $stmt->bindValue(':' . $column, $value, is_int($value) ? PDO::PARAM_INT : ($value === null ? PDO::PARAM_NULL : PDO::PARAM_STR));
                $stmt->bindValue(':recordId', (int)$id, PDO::PARAM_INT);
                $stmt->execute();
                if ($stmt->rowCount() === 0) {
                    $exists = $conn->prepare('SELECT 1 FROM public."' . $definition['table'] . '" WHERE "' . $definition['idColumn'] . '"=:id');
                    $exists->execute([':id'=>(int)$id]);
                    if (!$exists->fetchColumn()) jsonError('That master record no longer exists.', 404);
                }
            } else {
                $columns = array_keys($values);
                $sqlColumns = array_map(function ($column) { return '"' . str_replace('"', '""', $column) . '"'; }, $columns);
                $placeholders = array_map(function ($column) { return ':' . $column; }, $columns);
                $stmt = $conn->prepare('INSERT INTO public."' . $definition['table'] . '" (' . implode(', ', $sqlColumns) . ') VALUES (' . implode(', ', $placeholders) . ') RETURNING "' . $definition['idColumn'] . '"');
                foreach ($values as $column => $value) $stmt->bindValue(':' . $column, $value, is_int($value) ? PDO::PARAM_INT : ($value === null ? PDO::PARAM_NULL : PDO::PARAM_STR));
                $stmt->execute();
                $createdId = (int)$stmt->fetchColumn();
            }
        } catch (PDOException $e) {
            error_log('JAC Homes master file save error: ' . $e->getMessage());
            if ($e->getCode() === '23505') jsonError('A record with the same unique code, name, username, or email already exists.', 409);
            if ($e->getCode() === '23503') jsonError('Choose a related record that still exists.', 409);
            jsonError('The master record could not be saved. Check the entered values and try again.', 500);
        }
        return json_encode(['success'=>true, 'recordId'=>$isUpdate ? (int)$id : $createdId]);
    }

    function addMasterRecord($json) { return $this->saveRecord('', $json, false); }
    function updateMasterRecord($json) { return $this->saveRecord('', $json, true); }

    function deleteMasterRecord($json)
    {
        $conn = $this->requireBrokerConnection();
        $input = json_decode($json, true);
        $key = is_array($input) ? (string)($input['masterKey'] ?? '') : '';
        $id = is_array($input) ? filter_var($input['recordId'] ?? null, FILTER_VALIDATE_INT) : false;
        if (!$id || $id < 1) jsonError('Choose a valid master record to delete.', 422);
        $definition = $this->definition($key);
        $qualifiedName = 'public."' . $definition['table'] . '"';
        $idColumn = '"' . $definition['idColumn'] . '"';
        $exists = $conn->prepare("SELECT 1 FROM $qualifiedName WHERE $idColumn=:id");
        $exists->execute([':id'=>(int)$id]);
        if (!$exists->fetchColumn()) jsonError('That master record no longer exists.', 404);
        if ($definition['table'] === 'user_account' && (int)$id === (int)$_SESSION['user_id']) jsonError('You cannot deactivate your own account.', 409);

        if (isset($definition['softDelete'])) {
            $changes = [];
            foreach ($definition['softDelete'] as $column => $value) $changes[] = '"' . $column . '" = :' . $column;
            if ($definition['table'] === 'user_account') $changes[] = '"auth_token_version" = "auth_token_version" + 1, "updated_at" = CURRENT_TIMESTAMP';
            $stmt = $conn->prepare("UPDATE $qualifiedName SET " . implode(', ', $changes) . " WHERE $idColumn=:id");
            foreach ($definition['softDelete'] as $column => $value) $stmt->bindValue(':' . $column, $value);
            $stmt->bindValue(':id', (int)$id, PDO::PARAM_INT);
            $stmt->execute();
            return json_encode(['success'=>true, 'action'=>'deactivated']);
        }

        $refStmt = $conn->prepare("SELECT tc.table_name, kcu.column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu ON kcu.constraint_name=tc.constraint_name AND kcu.constraint_schema=tc.constraint_schema
            JOIN information_schema.constraint_column_usage ccu ON ccu.constraint_name=tc.constraint_name AND ccu.constraint_schema=tc.constraint_schema
            WHERE tc.constraint_type='FOREIGN KEY' AND ccu.table_schema='public'
              AND ccu.table_name=:tableName AND ccu.column_name=:columnName");
        $refStmt->execute([':tableName'=>$definition['table'], ':columnName'=>$definition['idColumn']]);
        foreach ($refStmt->fetchAll(PDO::FETCH_ASSOC) as $reference) {
            $childTable = 'public."' . str_replace('"', '""', $reference['table_name']) . '"';
            $childColumn = '"' . str_replace('"', '""', $reference['column_name']) . '"';
            $check = $conn->prepare("SELECT 1 FROM $childTable WHERE $childColumn=:id LIMIT 1");
            $check->execute([':id'=>(int)$id]);
            if ($check->fetchColumn()) jsonError('This record is used by other brokerage records and cannot be deleted. Keep it for history or deactivate it where available.', 409);
        }
        $stmt = $conn->prepare("DELETE FROM $qualifiedName WHERE $idColumn=:id");
        $stmt->execute([':id'=>(int)$id]);
        return json_encode(['success'=>true, 'action'=>'deleted']);
    }
}

$masterFiles = new MasterFiles();
$operation = requestOperation();
switch ($operation) {
    case 'getMasterFileNames':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') jsonError('Use GET to load master files.', 405);
        try { echo $masterFiles->getMasterFileNames(); }
        catch (Throwable $e) { error_log('JAC Homes master files API error: ' . $e->getMessage()); jsonError('Master files are temporarily unavailable.', 500); }
        break;
    case 'getMasterFileData':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') jsonError('Use GET to load master file records.', 405);
        try { echo $masterFiles->getMasterFileData(requestJson()); }
        catch (Throwable $e) { error_log('JAC Homes master file load error: ' . $e->getMessage()); jsonError('Master file records are temporarily unavailable.', 500); }
        break;
    case 'addMasterRecord':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Use POST to add a master record.', 405);
        requireTrustedOrigin();
        try { echo $masterFiles->addMasterRecord(requestJson()); }
        catch (Throwable $e) { error_log('JAC Homes master file create error: ' . $e->getMessage()); jsonError('The master record could not be added.', 500); }
        break;
    case 'updateMasterRecord':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Use POST to update a master record.', 405);
        requireTrustedOrigin();
        try { echo $masterFiles->updateMasterRecord(requestJson()); }
        catch (Throwable $e) { error_log('JAC Homes master file update error: ' . $e->getMessage()); jsonError('The master record could not be updated.', 500); }
        break;
    case 'deleteMasterRecord':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') jsonError('Use POST to delete a master record.', 405);
        requireTrustedOrigin();
        try { echo $masterFiles->deleteMasterRecord(requestJson()); }
        catch (Throwable $e) { error_log('JAC Homes master file delete error: ' . $e->getMessage()); jsonError('The master record could not be deleted.', 500); }
        break;
    default:
        jsonError('The requested master file operation is not available.', 404);
}
?>
