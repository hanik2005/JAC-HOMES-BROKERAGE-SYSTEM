<?php
require_once __DIR__ . "/common.php";

class Inquiry
{
    function createInquiry($json, $publicSubmission = false)
    {
        include "connection-pdo.php";

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Inquiry details were not received correctly.', 422);
        }

        startAppSession();
        $inquiryKind = strtolower(trim((string) ($json['inquiryKind'] ?? 'buyer')));
        $name = trim((string) ($json['name'] ?? ''));
        $email = trim((string) ($json['email'] ?? ''));
        $phone = trim((string) ($json['phone'] ?? ''));
        $facebookName = trim((string) ($json['facebookName'] ?? ''));
        $interest = trim((string) ($json['interest'] ?? '')) ?: 'Not sure yet';
        $location = trim((string) ($json['location'] ?? ''));
        $budget = trim((string) ($json['budget'] ?? ''));
        $message = trim((string) ($json['message'] ?? ''));
        $propertyValue = $json['propertyId'] ?? '';
        $propertyId = $inquiryKind === 'buyer' && $propertyValue !== ''
            ? filter_var($propertyValue, FILTER_VALIDATE_INT)
            : null;
        $ownerType = strtolower(trim((string) ($json['propertyOwnerType'] ?? '')));
        $ownerName = trim((string) ($json['propertyOwnerName'] ?? ''));
        $sellerProperties = [];
        $rawSellerProperties = $json['sellerProperties'] ?? null;
        if (is_array($rawSellerProperties)) {
            foreach ($rawSellerProperties as $property) {
                if (!is_array($property)) {
                    continue;
                }
                $sellerProperties[] = [
                    'name' => trim((string) ($property['name'] ?? '')),
                    'type' => trim((string) ($property['type'] ?? '')),
                    'location' => trim((string) ($property['location'] ?? '')),
                    'askingPrice' => trim((string) ($property['askingPrice'] ?? '')),
                ];
            }
        } elseif ($inquiryKind === 'seller') {
            // Keep compatibility with older clients that submit a single offer.
            $sellerProperties[] = [
                'name' => trim((string) ($json['sellerPropertyName'] ?? '')),
                'type' => trim((string) ($json['sellerPropertyType'] ?? '')),
                'location' => trim((string) ($json['sellerPropertyLocation'] ?? '')),
                'askingPrice' => trim((string) ($json['sellerAskingPrice'] ?? '')),
            ];
        }
        $sellerProperties = array_values(array_filter($sellerProperties, function ($property) {
            return $property['name'] !== '' || $property['type'] !== ''
                || $property['location'] !== '' || $property['askingPrice'] !== '';
        }));
        $firstSellerProperty = $sellerProperties[0] ?? ['name' => '', 'type' => '', 'location' => '', 'askingPrice' => ''];
        $sellerPropertyType = $firstSellerProperty['type'];
        $sellerLocation = $firstSellerProperty['location'];
        $askingPriceValue = $firstSellerProperty['askingPrice'];

        if (!in_array($inquiryKind, ['buyer', 'seller'], true)) {
            jsonError('Choose whether this is a buyer or seller inquiry.', 422);
        }

        if ($name == '' || strlen($name) > 200 || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($email) > 255 || $phone == '' || strlen($phone) > 30 || strlen($facebookName) > 255) {
            jsonError('Enter a name, valid email address, and contact number. Keep the Facebook name under 255 characters.', 422);
        }

        if ($inquiryKind === 'buyer' && $propertyValue !== '' && !$propertyId) {
            jsonError('Choose a valid property.', 422);
        }

        if ($inquiryKind === 'seller') {
            if (!in_array($ownerType, ['developer', 'individual'], true)
                || $ownerName === '' || strlen($ownerName) > 255
                || count($sellerProperties) < 1 || count($sellerProperties) > 20) {
                jsonError('Enter the owner details and add at least one property offer (up to 20).', 422);
            }
            foreach ($sellerProperties as $index => $property) {
                if ($property['type'] === '' || strlen($property['type']) > 100
                    || $property['location'] === '' || strlen($property['location']) > 255
                    || strlen($property['name']) > 255) {
                    jsonError('Each property offer needs a type and location. Property names are optional and may be up to 255 characters.', 422);
                }
                if ($property['askingPrice'] !== ''
                    && (!is_numeric($property['askingPrice']) || (float) $property['askingPrice'] < 0)) {
                    jsonError('Enter a valid asking price for property offer #' . ($index + 1) . '.', 422);
                }
            }
        }

        $creatorUserId = null;
        $assignedAgentId = null;
        if (!$publicSubmission) {
            $creatorRole = requireInquiryStaff($conn);
            $creatorUserId = (int) $_SESSION['user_id'];
            if ($inquiryKind !== 'seller') {
                jsonError('Staff can record buyer details only when creating an actual property reservation. Use the reservation form.', 403);
            }
            if (isSalesAgentRoleName($creatorRole)) {
                if ($ownerType === 'developer') {
                    jsonError('Sales agents can add seller leads for individual owners only. Developer seller leads are broker-managed.', 403);
                }
                $assignedAgentId = currentAgentId($conn);
                if ($assignedAgentId === null) {
                    jsonError('This sales agent account is not linked to an active agent profile.', 403);
                }
            } elseif ($ownerType !== 'developer') {
                $assignedAgentValue = $json['assignedAgentId'] ?? null;
                if ($assignedAgentValue !== '' && $assignedAgentValue !== null) {
                    $assignedAgentId = filter_var($assignedAgentValue, FILTER_VALIDATE_INT);
                    if (!$assignedAgentId) {
                        jsonError('Choose an active listing agent or leave the seller lead broker-managed.', 422);
                    }
                }
            }
            if ($assignedAgentId !== null) {
                $agentCheck = $conn->prepare(
                    "SELECT a.agent_id
                     FROM public.agent a
                     INNER JOIN public.user_account u ON u.user_id = a.user_id
                     INNER JOIN public.role r ON r.role_id = u.role_id
                     WHERE a.agent_id = :agentId
                       AND LOWER(a.agent_status) = 'active'
                       AND LOWER(u.account_status) = 'active'
                       AND (
                           (LOWER(r.role_name) LIKE '%sales%' AND LOWER(r.role_name) LIKE '%agent%')
                           OR LOWER(r.role_name) IN ('administrator', 'admin', 'broker', 'broker administrator')
                       )"
                );
                $agentCheck->bindValue(':agentId', $assignedAgentId, PDO::PARAM_INT);
                $agentCheck->execute();
                if (!$agentCheck->fetchColumn()) {
                    jsonError('Choose an active listing agent.', 422);
                }
            }
        }

        $detailLines = [];
        if ($inquiryKind === 'seller') {
            $detailLines[] = 'Owner type: ' . ($ownerType === 'developer' ? 'Company / developer' : 'Individual / non-developer');
            $detailLines[] = "Property owner: $ownerName";
            foreach ($sellerProperties as $index => $property) {
                $offerLabel = 'Property offer #' . ($index + 1);
                if ($property['name'] !== '') {
                    $detailLines[] = $offerLabel . ' name: ' . $property['name'];
                }
                $detailLines[] = $offerLabel . ' type: ' . $property['type'];
                $detailLines[] = $offerLabel . ' location: ' . $property['location'];
                if ($property['askingPrice'] !== '') {
                    $detailLines[] = $offerLabel . ' asking price: ' . $property['askingPrice'];
                }
            }
        } else {
            $detailLines[] = "Property interest: $interest";
            if ($location != '') {
                $detailLines[] = "Preferred location: $location";
            }
            if ($budget != '') {
                $detailLines[] = "Estimated budget: $budget";
            }
        }
        if ($message != '') {
            $detailLines[] = "Message: $message";
        }
        $inquiryMessage = implode("\n", $detailLines);

        try {
            $conn->beginTransaction();

            if ($inquiryKind === 'buyer' && $propertyId !== null) {
                $propertyCheck = $conn->prepare(
                    "SELECT property_id FROM public.property
                     WHERE property_id = :propertyId
                        AND LOWER(approval_status) = 'approved'
                        AND LOWER(property_status) IN ('available', 'active')"
                );
                $propertyCheck->bindParam(':propertyId', $propertyId, PDO::PARAM_INT);
                $propertyCheck->execute();
                if (!$propertyCheck->fetchColumn()) {
                    throw new DomainException('The selected property is no longer available.');
                }
            }

            $buyerStmt = $conn->prepare(
                "INSERT INTO public.buyer (buyer_name, buyer_status, email, phone_number, facebook_name)
                 VALUES (:buyerName, 'prospect', :email, :phone, :facebookName)"
            );
            $buyerStmt->bindParam(':buyerName', $name);
            $buyerStmt->bindParam(':email', $email);
            $buyerStmt->bindParam(':phone', $phone);
            if ($facebookName === '') {
                $buyerStmt->bindValue(':facebookName', null, PDO::PARAM_NULL);
            } else {
                $buyerStmt->bindParam(':facebookName', $facebookName);
            }
            $buyerStmt->execute();
            $buyerId = (int) $conn->lastInsertId('public.buyer_buyer_id_seq');

            $inquiryType = $inquiryKind === 'seller'
                ? 'Property for sale'
                : substr($interest, 0, 50);
            $inquiryStatus = 'new';
            $inquiryStmt = $conn->prepare(
                "INSERT INTO public.client_inquiry
                    (buyer_id, property_id, assigned_agent_id, inquiry_type, inquiry_kind,
                     inquiry_message, inquiry_status, approval_status, property_owner_type,
                     property_owner_name, seller_property_type, seller_property_location,
                     seller_asking_price, created_by_user_id)
                 VALUES (:buyerId, :propertyId, :assignedAgentId, :inquiryType, :inquiryKind,
                         :inquiryMessage, :inquiryStatus, 'pending_review', :ownerType,
                         :ownerName, :sellerPropertyType, :sellerLocation, :askingPrice, :creatorUserId)"
            );
            $inquiryStmt->bindParam(':buyerId', $buyerId, PDO::PARAM_INT);
            if ($propertyId === null) {
                $inquiryStmt->bindValue(':propertyId', null, PDO::PARAM_NULL);
            } else {
                $inquiryStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            }
            if ($assignedAgentId === null) {
                $inquiryStmt->bindValue(':assignedAgentId', null, PDO::PARAM_NULL);
            } else {
                $inquiryStmt->bindValue(':assignedAgentId', $assignedAgentId, PDO::PARAM_INT);
            }
            $inquiryStmt->bindParam(':inquiryType', $inquiryType);
            $inquiryStmt->bindParam(':inquiryKind', $inquiryKind);
            $inquiryStmt->bindParam(':inquiryMessage', $inquiryMessage);
            $inquiryStmt->bindParam(':inquiryStatus', $inquiryStatus);
            if ($ownerType === '') {
                $inquiryStmt->bindValue(':ownerType', null, PDO::PARAM_NULL);
                $inquiryStmt->bindValue(':ownerName', null, PDO::PARAM_NULL);
                $inquiryStmt->bindValue(':sellerPropertyType', null, PDO::PARAM_NULL);
                $inquiryStmt->bindValue(':sellerLocation', null, PDO::PARAM_NULL);
            } else {
                $inquiryStmt->bindValue(':ownerType', $ownerType);
                $inquiryStmt->bindValue(':ownerName', $ownerName);
                $inquiryStmt->bindValue(':sellerPropertyType', $sellerPropertyType);
                $inquiryStmt->bindValue(':sellerLocation', $sellerLocation);
            }
            if ($askingPriceValue === '') {
                $inquiryStmt->bindValue(':askingPrice', null, PDO::PARAM_NULL);
            } else {
                $inquiryStmt->bindValue(':askingPrice', $askingPriceValue);
            }
            if ($creatorUserId === null) {
                $inquiryStmt->bindValue(':creatorUserId', null, PDO::PARAM_NULL);
            } else {
                $inquiryStmt->bindValue(':creatorUserId', $creatorUserId, PDO::PARAM_INT);
            }
            $inquiryStmt->execute();
            $inquiryId = (int) $conn->lastInsertId('public.client_inquiry_client_inquiry_id_seq');

            if ($inquiryKind === 'seller') {
                $offerStmt = $conn->prepare(
                    "INSERT INTO public.seller_property_offer
                        (client_inquiry_id, property_name, property_type, location, asking_price)
                     VALUES (:inquiryId, :propertyName, :propertyType, :location, :askingPrice)"
                );
                foreach ($sellerProperties as $property) {
                    $offerStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
                    if ($property['name'] === '') {
                        $offerStmt->bindValue(':propertyName', null, PDO::PARAM_NULL);
                    } else {
                        $offerStmt->bindValue(':propertyName', $property['name']);
                    }
                    $offerStmt->bindValue(':propertyType', $property['type']);
                    $offerStmt->bindValue(':location', $property['location']);
                    if ($property['askingPrice'] === '') {
                        $offerStmt->bindValue(':askingPrice', null, PDO::PARAM_NULL);
                    } else {
                        $offerStmt->bindValue(':askingPrice', $property['askingPrice']);
                    }
                    $offerStmt->execute();
                }
            }

            $conn->commit();
            return json_encode([
                'success' => true,
                'inquiryId' => $inquiryId,
                'approvalStatus' => 'pending_review'
            ]);
        } catch (DomainException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            jsonError($e->getMessage(), 422);
        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }

    function convertSellerLeadToListing($json)
    {
        include "connection-pdo.php";
        $roleName = requireInquiryStaff($conn);
        $isBroker = isBrokerRoleName($roleName);
        $isSalesAgent = isSalesAgentRoleName($roleName);
        if (!$isBroker && !$isSalesAgent) {
            jsonError('Only the broker or assigned sales agent can create a seller listing.', 403);
        }

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Listing details were not received correctly.', 422);
        }
        $inquiryId = filter_var($json['inquiryId'] ?? null, FILTER_VALIDATE_INT);
        $offerId = filter_var($json['sellerPropertyOfferId'] ?? null, FILTER_VALIDATE_INT);
        $assignedAgentValue = $json['assignedAgentId'] ?? null;
        $requestedAgentId = $assignedAgentValue === '' || $assignedAgentValue === null
            ? null
            : filter_var($assignedAgentValue, FILTER_VALIDATE_INT);
        $listingTitle = trim((string) ($json['listingTitle'] ?? ''));
        $propertyType = trim((string) ($json['propertyType'] ?? ''));
        $location = trim((string) ($json['location'] ?? ''));
        $listPriceValue = trim((string) ($json['listPrice'] ?? ''));
        $description = trim((string) ($json['description'] ?? ''));

        if (!$inquiryId || !$offerId || ($assignedAgentValue !== '' && $assignedAgentValue !== null && !$requestedAgentId)) {
            jsonError('Choose a valid seller inquiry, property offer, and sales agent.', 422);
        }
        if ($listingTitle === '' || strlen($listingTitle) > 255
            || $propertyType === '' || strlen($propertyType) > 100
            || $location === '' || strlen($location) > 255
            || strlen($description) > 5000) {
            jsonError('Enter a listing title, property type, and location. Keep the description under 5,000 characters.', 422);
        }
        if (!is_numeric($listPriceValue) || (float) $listPriceValue <= 0 || (float) $listPriceValue > 999999999999.99) {
            jsonError('Enter a valid listing price greater than zero.', 422);
        }

        try {
            $conn->beginTransaction();
            $inquiryStmt = $conn->prepare(
                "SELECT ci.client_inquiry_id, ci.property_id, ci.assigned_agent_id,
                        ci.inquiry_kind, ci.approval_status, ci.property_owner_type,
                        ci.property_owner_name, ci.reviewed_by_user_id,
                        b.buyer_name, b.email, b.phone_number
                 FROM public.client_inquiry ci
                 INNER JOIN public.buyer b ON b.buyer_id = ci.buyer_id
                 WHERE ci.client_inquiry_id = :inquiryId
                 FOR UPDATE OF ci"
            );
            $inquiryStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $inquiryStmt->execute();
            $sellerLead = $inquiryStmt->fetch(PDO::FETCH_ASSOC);
            if (!$sellerLead) {
                throw new DomainException('Seller inquiry not found. Refresh the inquiry list and try again.');
            }
            if ($sellerLead['inquiry_kind'] !== 'seller' || $sellerLead['approval_status'] !== 'approved') {
                throw new DomainException('Only broker-approved seller inquiries can be converted to a listing.');
            }
            $offerStmt = $conn->prepare(
                "SELECT seller_property_offer_id, property_name, property_type, location,
                        asking_price, listing_property_id
                 FROM public.seller_property_offer
                 WHERE seller_property_offer_id = :offerId
                   AND client_inquiry_id = :inquiryId
                 FOR UPDATE"
            );
            $offerStmt->bindValue(':offerId', $offerId, PDO::PARAM_INT);
            $offerStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $offerStmt->execute();
            $sellerProperty = $offerStmt->fetch(PDO::FETCH_ASSOC);
            if (!$sellerProperty) {
                throw new DomainException('The selected property offer no longer exists. Refresh the seller inquiry.');
            }
            if ($sellerProperty['listing_property_id'] !== null) {
                $existingProperty = $conn->prepare(
                    "SELECT property_id, property_code, property_name
                     FROM public.property WHERE property_id = :propertyId"
                );
                $existingProperty->bindValue(':propertyId', (int) $sellerProperty['listing_property_id'], PDO::PARAM_INT);
                $existingProperty->execute();
                $listing = $existingProperty->fetch(PDO::FETCH_ASSOC);
                if ($listing) {
                    $conn->commit();
                    return json_encode([
                        'success' => true,
                        'alreadyConverted' => true,
                        'propertyId' => (int) $listing['property_id'],
                        'propertyCode' => $listing['property_code'],
                        'propertyName' => $listing['property_name'],
                    ]);
                }
                throw new DomainException('This property offer is linked to a listing that no longer exists. Ask the broker to review it.');
            }

            $ownerType = strtolower((string) $sellerLead['property_owner_type']);
            if (!in_array($ownerType, ['developer', 'individual'], true)) {
                throw new DomainException('The seller inquiry is missing a valid owner type.');
            }

            $assignedAgentId = null;
            if ($ownerType === 'developer') {
                if (!$isBroker) {
                    throw new DomainException('Developer listings are created and assigned by the broker.');
                }
                $assignedAgentId = currentAgentId($conn);
                if ($assignedAgentId === null) {
                    throw new DomainException('The broker account needs an active agent profile before a developer listing can be created.');
                }
            } elseif ($isBroker) {
                $assignedAgentId = $requestedAgentId === null
                    ? ($sellerLead['assigned_agent_id'] === null ? null : (int) $sellerLead['assigned_agent_id'])
                    : (int) $requestedAgentId;
                if ($assignedAgentId === null) {
                    throw new DomainException('Assign this seller lead to a sales agent before creating its listing.');
                }
            } else {
                $currentAgentId = currentAgentId($conn);
                if ($currentAgentId === null) {
                    throw new DomainException('This sales agent account is not linked to an active agent profile.');
                }
                $isAssignedAgent = (int) ($sellerLead['assigned_agent_id'] ?? 0) === $currentAgentId;
                if (!$isAssignedAgent) {
                    $collaborationStmt = $conn->prepare(
                        "SELECT 1 FROM public.listing_collaboration
                         WHERE client_inquiry_id = :inquiryId
                           AND agent_id = :agentId
                           AND status = 'approved'
                         LIMIT 1"
                    );
                    $collaborationStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
                    $collaborationStmt->bindValue(':agentId', $currentAgentId, PDO::PARAM_INT);
                    $collaborationStmt->execute();
                    if (!$collaborationStmt->fetchColumn()) {
                        throw new DomainException('Only the assigned listing agent or an approved listing partner can create this listing.');
                    }
                }
                $assignedAgentId = (int) ($sellerLead['assigned_agent_id'] ?? 0);
                if (!$assignedAgentId) {
                    throw new DomainException('Ask the broker to assign this seller lead before creating its listing.');
                }
            }

            if ($ownerType === 'individual') {
                $agentCheck = $conn->prepare(
                    "SELECT a.agent_id
                     FROM public.agent a
                     INNER JOIN public.user_account u ON u.user_id = a.user_id
                     INNER JOIN public.role r ON r.role_id = u.role_id
                     WHERE a.agent_id = :agentId
                       AND LOWER(a.agent_status) = 'active'
                       AND LOWER(u.account_status) = 'active'
                       AND (
                           (LOWER(r.role_name) LIKE '%sales%' AND LOWER(r.role_name) LIKE '%agent%')
                           OR LOWER(r.role_name) IN ('administrator', 'admin', 'broker', 'broker administrator')
                       )"
                );
                $agentCheck->bindValue(':agentId', $assignedAgentId, PDO::PARAM_INT);
                $agentCheck->execute();
                if (!$agentCheck->fetchColumn()) {
                throw new DomainException('Choose an active listing agent for this individual-owned listing.');
                }
            }

            $ownerStmt = $conn->prepare(
                "INSERT INTO public.owner (owner_type, owner_name, contact_person, contact_number, email, address)
                 VALUES (:ownerType, :ownerName, :contactPerson, :phone, :email, :address)
                 RETURNING owner_id"
            );
            $ownerStmt->bindValue(':ownerType', $ownerType === 'developer' ? 'Corporation' : 'Individual');
            $ownerStmt->bindValue(':ownerName', $sellerLead['property_owner_name']);
            $ownerStmt->bindValue(':contactPerson', $sellerLead['buyer_name']);
            $ownerStmt->bindValue(':phone', $sellerLead['phone_number']);
            $ownerStmt->bindValue(':email', $sellerLead['email']);
            $ownerStmt->bindValue(':address', $location);
            $ownerStmt->execute();
            $ownerId = (int) $ownerStmt->fetchColumn();

            $year = date('Y');
            $lockStmt = $conn->prepare("SELECT pg_advisory_xact_lock(hashtext(:lockKey)::bigint)");
            $lockStmt->bindValue(':lockKey', 'jachomes-property-code-' . $year);
            $lockStmt->execute();
            $sequenceStmt = $conn->prepare(
                "SELECT COALESCE(MAX(split_part(property_code, '-', 3)::integer), 0) + 1
                 FROM public.property
                 WHERE property_code ~ :codePattern"
            );
            $sequenceStmt->bindValue(':codePattern', '^P-' . $year . '-[0-9]+$');
            $sequenceStmt->execute();
            $sequenceNumber = (int) $sequenceStmt->fetchColumn();
            $propertyCode = 'P-' . $year . '-' . str_pad((string) $sequenceNumber, 3, '0', STR_PAD_LEFT);

            $propertyStmt = $conn->prepare(
                "INSERT INTO public.property
                    (property_code, project_id, property_type, property_title, property_name,
                     description, city, list_price, property_status, approval_status,
                     encoded_by_user_id, assigned_agent_id, date_listed)
                 VALUES
                    (:propertyCode, NULL, :propertyType, :propertyTitle, :propertyName,
                     :description, :city, :listPrice, 'available', 'approved',
                     :encodedBy, :assignedAgentId, CURRENT_DATE)
                 RETURNING property_id"
            );
            $propertyStmt->bindValue(':propertyCode', $propertyCode);
            $propertyStmt->bindValue(':propertyType', $propertyType);
            $propertyStmt->bindValue(':propertyTitle', $listingTitle);
            $propertyStmt->bindValue(':propertyName', $listingTitle);
            if ($description === '') {
                $propertyStmt->bindValue(':description', null, PDO::PARAM_NULL);
            } else {
                $propertyStmt->bindValue(':description', $description);
            }
            $propertyStmt->bindValue(':city', $location);
            $propertyStmt->bindValue(':listPrice', $listPriceValue);
            $propertyStmt->bindValue(':encodedBy', (int) $_SESSION['user_id'], PDO::PARAM_INT);
            $propertyStmt->bindValue(':assignedAgentId', $assignedAgentId, PDO::PARAM_INT);
            $propertyStmt->execute();
            $propertyId = (int) $propertyStmt->fetchColumn();

            $approvalHistoryStmt = $conn->prepare(
                "INSERT INTO public.property_approval_history
                    (property_id, reviewed_by_user_id, decision, change_remarks)
                 VALUES (:propertyId, :reviewedBy, 'approved', :remarks)"
            );
            $approvalHistoryStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $reviewedBy = $sellerLead['reviewed_by_user_id'] === null
                ? (int) $_SESSION['user_id']
                : (int) $sellerLead['reviewed_by_user_id'];
            $approvalHistoryStmt->bindValue(':reviewedBy', $reviewedBy, PDO::PARAM_INT);
            $approvalHistoryStmt->bindValue(':remarks', 'Created from broker-approved seller inquiry #' . $inquiryId);
            $approvalHistoryStmt->execute();

            $statusHistoryStmt = $conn->prepare(
                "INSERT INTO public.property_status_history
                    (property_id, status, changed_by_user_id, change_remarks)
                 VALUES (:propertyId, 'available', :changedBy, :remarks)"
            );
            $statusHistoryStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $statusHistoryStmt->bindValue(':changedBy', (int) $_SESSION['user_id'], PDO::PARAM_INT);
            $statusHistoryStmt->bindValue(':remarks', 'Listing created from seller inquiry #' . $inquiryId);
            $statusHistoryStmt->execute();

            $ownershipStmt = $conn->prepare(
                "INSERT INTO public.property_owner
                    (property_id, owner_id, ownership_share_percent, is_primary_contact)
                 VALUES (:propertyId, :ownerId, 100, TRUE)"
            );
            $ownershipStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $ownershipStmt->bindValue(':ownerId', $ownerId, PDO::PARAM_INT);
            $ownershipStmt->execute();

            $linkStmt = $conn->prepare(
                "UPDATE public.seller_property_offer
                 SET listing_property_id = :propertyId
                 WHERE seller_property_offer_id = :offerId
                   AND client_inquiry_id = :inquiryId
                   AND listing_property_id IS NULL"
            );
            $linkStmt->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $linkStmt->bindValue(':offerId', $offerId, PDO::PARAM_INT);
            $linkStmt->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $linkStmt->execute();
            if ($linkStmt->rowCount() !== 1) {
                throw new DomainException('This property offer was converted by another user. Refresh the seller inquiry.');
            }

            $legacyInquiryLink = $conn->prepare(
                "UPDATE public.client_inquiry
                 SET property_id = COALESCE(property_id, :propertyId),
                     assigned_agent_id = :assignedAgentId
                 WHERE client_inquiry_id = :inquiryId"
            );
            $legacyInquiryLink->bindValue(':propertyId', $propertyId, PDO::PARAM_INT);
            $legacyInquiryLink->bindValue(':assignedAgentId', $assignedAgentId, PDO::PARAM_INT);
            $legacyInquiryLink->bindValue(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $legacyInquiryLink->execute();

            $conn->commit();
            return json_encode([
                'success' => true,
                'alreadyConverted' => false,
                'propertyId' => $propertyId,
                'propertyCode' => $propertyCode,
                'propertyName' => $listingTitle,
            ]);
        } catch (DomainException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            jsonError($e->getMessage(), 422);
        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }

    function getInquiries()
    {
        include "connection-pdo.php";
        $roleName = requireInquiryStaff($conn);
        $isBroker = isBrokerRoleName($roleName);
        $agentId = currentAgentId($conn);
        if (!$isBroker && $agentId === null) {
            jsonError('This sales agent account is not linked to an active agent profile.', 403);
        }

        $sql = "SELECT
                    ci.client_inquiry_id,
                    ci.buyer_id,
                    ci.property_id,
                    ci.assigned_agent_id,
                    ci.created_by_user_id,
                    ci.inquiry_type,
                    ci.inquiry_kind,
                    ci.inquiry_message,
                    ci.inquiry_status,
                    ci.approval_status,
                    ci.property_owner_type,
                    ci.property_owner_name,
                    ci.seller_property_type,
                    ci.seller_property_location,
                    ci.seller_asking_price,
                    ci.reviewed_at,
                    ci.rejection_reason,
                    ci.inquiry_date,
                    b.buyer_name,
                    b.email,
                    b.phone_number,
                    b.facebook_name,
                    p.property_code,
                    p.property_name,
                    p.property_type,
                    COALESCE((
                        SELECT json_agg(json_build_object(
                            'seller_property_offer_id', spo.seller_property_offer_id,
                            'property_name', spo.property_name,
                            'property_type', spo.property_type,
                            'location', spo.location,
                            'asking_price', spo.asking_price,
                            'listing_property_id', spo.listing_property_id,
                            'listing_property_code', offer_property.property_code,
                            'listing_property_name', offer_property.property_name
                        ) ORDER BY spo.seller_property_offer_id)
                        FROM public.seller_property_offer spo
                        LEFT JOIN public.property offer_property
                          ON offer_property.property_id = spo.listing_property_id
                        WHERE spo.client_inquiry_id = ci.client_inquiry_id
                    ), '[]'::json) AS seller_properties,
                    COALESCE(NULLIF(TRIM(CONCAT_WS(' ', cu.first_name, NULLIF(cu.middle_name, ''), cu.last_name)), ''), 'None') AS created_by_name,
                    CASE WHEN ru.user_id IS NULL THEN NULL ELSE TRIM(CONCAT_WS(' ', ru.first_name, NULLIF(ru.middle_name, ''), ru.last_name)) END AS reviewed_by_name,
                    TRIM(CONCAT_WS(' ', au.first_name, NULLIF(au.middle_name, ''), au.last_name)) AS assigned_agent_name
                FROM public.client_inquiry ci
                INNER JOIN public.buyer b ON b.buyer_id = ci.buyer_id
                LEFT JOIN public.property p ON p.property_id = ci.property_id
                LEFT JOIN public.agent a ON a.agent_id = ci.assigned_agent_id
                LEFT JOIN public.user_account au ON au.user_id = a.user_id
                LEFT JOIN public.user_account cu ON cu.user_id = ci.created_by_user_id
                LEFT JOIN public.user_account ru ON ru.user_id = ci.reviewed_by_user_id";
        if (!$isBroker) {
            $sql .= " WHERE ci.assigned_agent_id = :agentId";
        }
        $sql .= " ORDER BY ci.inquiry_date DESC, ci.client_inquiry_id DESC";
        $stmt = $conn->prepare($sql);
        if (!$isBroker) {
            $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        }
        $stmt->execute();
        $inquiries = $stmt->fetchAll(PDO::FETCH_ASSOC);
        foreach ($inquiries as &$inquiry) {
            if (is_string($inquiry['seller_properties'] ?? null)) {
                $inquiry['seller_properties'] = json_decode($inquiry['seller_properties'], true) ?: [];
            }
            if (!is_array($inquiry['seller_properties'] ?? null)) {
                $inquiry['seller_properties'] = [];
            }
            foreach ($inquiry['seller_properties'] as &$sellerProperty) {
                $sellerProperty['seller_property_offer_id'] = (int) $sellerProperty['seller_property_offer_id'];
                $sellerProperty['asking_price'] = $sellerProperty['asking_price'] === null ? null : (float) $sellerProperty['asking_price'];
                $sellerProperty['listing_property_id'] = $sellerProperty['listing_property_id'] === null ? null : (int) $sellerProperty['listing_property_id'];
            }
            unset($sellerProperty);
            if (!in_array($inquiry['inquiry_status'], ['new', 'reserved', 'closed'], true)) {
                $inquiry['inquiry_status'] = 'new';
            }
            $assignedAgentId = $inquiry['assigned_agent_id'] === null ? null : (int) $inquiry['assigned_agent_id'];
            $inquiry['assigned_agent_id'] = $assignedAgentId;
            $inquiry['property_id'] = $inquiry['property_id'] === null ? null : (int) $inquiry['property_id'];
            $inquiry['can_edit'] = $isBroker
                ? ($assignedAgentId === null || ($agentId !== null && $assignedAgentId === $agentId))
                : $assignedAgentId === (int) $agentId;
        }
        unset($inquiry);

        $agentSql = "SELECT
                        a.agent_id,
                        TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name)) AS agent_name
                    FROM public.agent a
                    INNER JOIN public.user_account u ON u.user_id = a.user_id
                    INNER JOIN public.role r ON r.role_id = u.role_id
                    WHERE LOWER(a.agent_status) = 'active'
                        AND LOWER(u.account_status) = 'active'
                        AND (
                            (LOWER(r.role_name) LIKE '%sales%' AND LOWER(r.role_name) LIKE '%agent%')
                            OR LOWER(r.role_name) IN ('administrator', 'admin', 'broker', 'broker administrator')
                        )
                    ORDER BY u.first_name, u.last_name";
        $agentStmt = $conn->prepare($agentSql);
        $agentStmt->execute();

        $agents = $agentStmt->fetchAll(PDO::FETCH_ASSOC);
        if (!$isBroker) {
            $agents = array_values(array_filter($agents, function ($agent) use ($agentId) {
                return (int) $agent['agent_id'] === $agentId;
            }));
        }

        return json_encode([
            'inquiries' => $inquiries,
            'agents' => $agents
        ]);
    }

    function updateInquiry($json)
    {
        include "connection-pdo.php";
        $roleName = requireInquiryStaff($conn);
        $isBroker = isBrokerRoleName($roleName);
        $currentAgentId = currentAgentId($conn);
        if (!$isBroker && $currentAgentId === null) {
            jsonError('This sales agent account is not linked to an active agent profile.', 403);
        }

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Inquiry details were not received correctly.', 422);
        }

        $inquiryId = filter_var($json['inquiryId'] ?? null, FILTER_VALIDATE_INT);
        $agentValue = $json['assignedAgentId'] ?? null;
        $agentId = $agentValue === '' || $agentValue === null
            ? null
            : filter_var($agentValue, FILTER_VALIDATE_INT);

        if (!$inquiryId
            || ($agentValue !== '' && $agentValue !== null && !$agentId)) {
            jsonError('Choose a valid inquiry and sales agent.', 422);
        }

        $existingStmt = $conn->prepare(
            "SELECT assigned_agent_id, approval_status, inquiry_kind, property_owner_type, inquiry_status
             FROM public.client_inquiry
             WHERE client_inquiry_id = :inquiryId"
        );
        $existingStmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
        $existingStmt->execute();
        $existingInquiry = $existingStmt->fetch(PDO::FETCH_ASSOC);
        if (!$existingInquiry) {
            jsonError('Inquiry not found.', 404);
        }
        if ($existingInquiry['approval_status'] !== 'approved') {
            jsonError('The broker must approve this inquiry before its workflow can be updated.', 409);
        }
        $isSellerInquiry = $existingInquiry['inquiry_kind'] === 'seller';
        if ($isBroker) {
            $assignedToBrokerProfile = $currentAgentId !== null
                && (int) ($existingInquiry['assigned_agent_id'] ?? 0) === $currentAgentId;
            if ($existingInquiry['assigned_agent_id'] !== null && !$assignedToBrokerProfile) {
                jsonError('The administrator can view this inquiry, but only its assigned handler can update it.', 403);
            }
            if ($assignedToBrokerProfile && (int) ($agentId ?? 0) !== $currentAgentId) {
                jsonError('A broker acting as the assigned agent can update only their own assigned inquiry.', 403);
            }
            if ($existingInquiry['assigned_agent_id'] === null && $agentId === null) {
                jsonError('Choose an active listing agent to assign this inquiry.', 422);
            }
        }
        if ($isSellerInquiry
            && $existingInquiry['property_owner_type'] === 'developer') {
            jsonError('Developer seller leads are handled through the broker listing process and cannot be manually assigned.', 403);
        }
        if (!$isBroker && ((int) $existingInquiry['assigned_agent_id'] !== $currentAgentId
            || $agentId !== $currentAgentId)) {
            jsonError('Sales agents can only update inquiries assigned to them.', 403);
        }

        if ($agentId !== null) {
            $agentCheck = $conn->prepare(
                "SELECT a.agent_id
                 FROM public.agent a
                 INNER JOIN public.user_account u ON u.user_id = a.user_id
                 INNER JOIN public.role r ON r.role_id = u.role_id
                 WHERE a.agent_id = :agentId
                   AND LOWER(a.agent_status) = 'active'
                   AND LOWER(u.account_status) = 'active'
                   AND (
                       (LOWER(r.role_name) LIKE '%sales%' AND LOWER(r.role_name) LIKE '%agent%')
                       OR LOWER(r.role_name) IN ('administrator', 'admin', 'broker', 'broker administrator')
                   )"
            );
            $agentCheck->bindParam(':agentId', $agentId, PDO::PARAM_INT);
            $agentCheck->execute();
            if (!$agentCheck->fetchColumn()) {
                jsonError('Choose an active listing agent.', 422);
            }
        }

        $stmt = $conn->prepare(
            "UPDATE public.client_inquiry
             SET assigned_agent_id = :agentId
             WHERE client_inquiry_id = :inquiryId"
        );
        if ($agentId === null) {
            $stmt->bindValue(':agentId', null, PDO::PARAM_NULL);
        } else {
            $stmt->bindValue(':agentId', $agentId, PDO::PARAM_INT);
        }
        $stmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
        $stmt->execute();
        if ($stmt->rowCount() == 0) {
            $checkStmt = $conn->prepare(
                "SELECT client_inquiry_id FROM public.client_inquiry WHERE client_inquiry_id = :inquiryId"
            );
            $checkStmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $checkStmt->execute();
            if (!$checkStmt->fetchColumn()) {
                jsonError('Inquiry not found.', 404);
            }
        }

        return json_encode(['success' => true]);
    }

    function reviewInquiry($json)
    {
        include "connection-pdo.php";
        requireBroker($conn);

        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Inquiry review details were not received correctly.', 422);
        }

        $inquiryId = filter_var($json['inquiryId'] ?? null, FILTER_VALIDATE_INT);
        $decision = $json['decision'] ?? '';
        $rejectionReason = trim((string) ($json['rejectionReason'] ?? ''));
        if (!$inquiryId || !in_array($decision, ['approved', 'rejected'], true)) {
            jsonError('Choose an inquiry and approve or reject it.', 422);
        }
        if ($decision === 'rejected' && ($rejectionReason === '' || strlen($rejectionReason) > 1000)) {
            jsonError('Add a rejection reason of up to 1,000 characters.', 422);
        }

        $stmt = $conn->prepare(
            "UPDATE public.client_inquiry
             SET approval_status = :decision,
                 reviewed_by_user_id = :reviewedBy,
                 reviewed_at = CURRENT_TIMESTAMP,
                 rejection_reason = :rejectionReason
             WHERE client_inquiry_id = :inquiryId
               AND approval_status = 'pending_review'"
        );
        $stmt->bindParam(':decision', $decision);
        $reviewedBy = (int) $_SESSION['user_id'];
        $stmt->bindParam(':reviewedBy', $reviewedBy, PDO::PARAM_INT);
        if ($decision === 'rejected') {
            $stmt->bindValue(':rejectionReason', $rejectionReason);
        } else {
            $stmt->bindValue(':rejectionReason', null, PDO::PARAM_NULL);
        }
        $stmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
        $stmt->execute();
        if ($stmt->rowCount() === 0) {
            $checkStmt = $conn->prepare(
                "SELECT approval_status FROM public.client_inquiry WHERE client_inquiry_id = :inquiryId"
            );
            $checkStmt->bindParam(':inquiryId', $inquiryId, PDO::PARAM_INT);
            $checkStmt->execute();
            $currentStatus = $checkStmt->fetchColumn();
            if ($currentStatus === false) {
                jsonError('Inquiry not found.', 404);
            }
            jsonError('This inquiry has already been reviewed.', 409);
        }

        return json_encode(['success' => true, 'approvalStatus' => $decision]);
    }
}

$operation = '';
$json = '';
if ($_SERVER['REQUEST_METHOD'] == 'GET') {
    $operation = $_GET['operation'] ?? '';
    $json = isset($_GET['json']) ? $_GET['json'] : '';
} else if ($_SERVER['REQUEST_METHOD'] == 'POST') {
    $operation = $_POST['operation'] ?? '';
    $json = isset($_POST['json']) ? $_POST['json'] : '';
} else {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Invalid request method.']);
    exit;
}

$inquiry = new Inquiry();
try {
    switch ($operation) {
        case 'createInquiry':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to create an inquiry.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->createInquiry($json);
            break;
        case 'createPublicInquiry':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to create a public inquiry.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->createInquiry($json, true);
            break;
        case 'getInquiries':
            if ($_SERVER['REQUEST_METHOD'] != 'GET') {
                jsonError('Use GET to load inquiries.', 405);
            }
            echo $inquiry->getInquiries();
            break;
        case 'updateInquiry':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to update an inquiry.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->updateInquiry($json);
            break;
        case 'reviewInquiry':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to review an inquiry.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->reviewInquiry($json);
            break;
        case 'convertSellerLeadToListing':
            if ($_SERVER['REQUEST_METHOD'] != 'POST') {
                jsonError('Use POST to create a seller property listing.', 405);
            }
            requireTrustedOrigin();
            echo $inquiry->convertSellerLeadToListing($json);
            break;
        default:
            jsonError('Invalid operation.', 400);
    }
} catch (Throwable $e) {
    error_log('JAC Homes inquiry API error: ' . $e->getMessage());
    jsonError('The inquiry service is temporarily unavailable.', 500);
}
?>
