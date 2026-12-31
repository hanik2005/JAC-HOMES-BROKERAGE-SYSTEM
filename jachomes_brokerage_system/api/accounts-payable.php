<?php
require_once __DIR__ . "/common.php";

class AccountsPayable
{
    function getPayables()
    {
        include "connection-pdo.php";
        requireAccountingOfficer($conn);

        $stmt = $conn->prepare(
            "SELECT
                ap.payable_id,
                ap.payee_type,
                ap.payee_name,
                ap.property_reference,
                ap.description,
                ap.amount_due,
                ap.amount_paid,
                (ap.amount_due - ap.amount_paid) AS balance_due,
                ap.due_date,
                CASE
                    WHEN ap.payable_status IN ('pending', 'partial') AND ap.due_date < CURRENT_DATE THEN 'overdue'
                    ELSE ap.payable_status
                END AS payable_status,
                ap.created_at,
                lp.paid_date AS latest_paid_date,
                lp.payment_reference AS latest_payment_reference,
                lp.payment_notes AS latest_payment_notes,
                lp.paid_by_name,
                COALESCE(pc.payment_count, 0) AS payment_count
             FROM public.accounts_payable ap
             LEFT JOIN LATERAL (
                SELECT
                    p.paid_date,
                    p.payment_reference,
                    p.payment_notes,
                    CASE WHEN u.user_id IS NULL THEN NULL
                         ELSE TRIM(CONCAT_WS(' ', u.first_name, NULLIF(u.middle_name, ''), u.last_name))
                    END AS paid_by_name
                FROM public.accounts_payable_payment p
                LEFT JOIN public.user_account u ON u.user_id = p.paid_by_user_id
                WHERE p.payable_id = ap.payable_id
                ORDER BY p.paid_at DESC, p.payable_payment_id DESC
                LIMIT 1
             ) lp ON TRUE
             LEFT JOIN LATERAL (
                SELECT COUNT(*) AS payment_count
                FROM public.accounts_payable_payment p
                WHERE p.payable_id = ap.payable_id
             ) pc ON TRUE
             ORDER BY ap.due_date, ap.payable_id DESC"
        );
        $stmt->execute();
        return json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));
    }

    function createPayable($json)
    {
        include "connection-pdo.php";
        requireAccountingOfficer($conn);
        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Accounts payable details were not received correctly.', 422);
        }

        $payeeType = strtolower(trim((string) ($json['payeeType'] ?? '')));
        $payeeName = trim((string) ($json['payeeName'] ?? ''));
        $propertyReference = trim((string) ($json['propertyReference'] ?? ''));
        $description = trim((string) ($json['description'] ?? ''));
        $amountValue = trim((string) ($json['amountDue'] ?? ''));
        $dueDate = trim((string) ($json['dueDate'] ?? ''));
        $parsedDueDate = DateTime::createFromFormat('!Y-m-d', $dueDate);

        if (!in_array($payeeType, ['seller', 'developer', 'vendor', 'agent', 'other'], true)
            || $payeeName === '' || strlen($payeeName) > 255
            || strlen($propertyReference) > 255
            || $description === '' || strlen($description) > 1500
            || $amountValue === '' || !is_numeric($amountValue)
            || (float) $amountValue <= 0 || (float) $amountValue > 999999999999.99
            || !$parsedDueDate || $parsedDueDate->format('Y-m-d') !== $dueDate) {
            jsonError('Enter a valid payee, description, amount due, and due date.', 422);
        }

        $stmt = $conn->prepare(
            "INSERT INTO public.accounts_payable
                (payee_type, payee_name, property_reference, description, amount_due, due_date, created_by_user_id)
             VALUES (:payeeType, :payeeName, :propertyReference, :description, :amountDue, :dueDate, :createdBy)
             RETURNING payable_id"
        );
        $stmt->bindValue(':payeeType', $payeeType);
        $stmt->bindValue(':payeeName', $payeeName);
        $stmt->bindValue(':propertyReference', $propertyReference === '' ? null : $propertyReference, $propertyReference === '' ? PDO::PARAM_NULL : PDO::PARAM_STR);
        $stmt->bindValue(':description', $description);
        $stmt->bindValue(':amountDue', number_format((float) $amountValue, 2, '.', ''));
        $stmt->bindValue(':dueDate', $dueDate);
        $stmt->bindValue(':createdBy', (int) $_SESSION['user_id'], PDO::PARAM_INT);
        $stmt->execute();
        return json_encode(['success' => true, 'payableId' => (int) $stmt->fetchColumn()]);
    }

    function recordPayment($json)
    {
        include "connection-pdo.php";
        requireAccountingOfficer($conn);
        $json = json_decode($json, true);
        if (!is_array($json)) {
            jsonError('Payable payment details were not received correctly.', 422);
        }

        $payableId = filter_var($json['payableId'] ?? null, FILTER_VALIDATE_INT);
        $amountValue = trim((string) ($json['amountPaid'] ?? ''));
        $paidDate = trim((string) ($json['paidDate'] ?? date('Y-m-d')));
        $reference = trim((string) ($json['paymentReference'] ?? ''));
        $notes = trim((string) ($json['paymentNotes'] ?? ''));
        $parsedPaidDate = DateTime::createFromFormat('!Y-m-d', $paidDate);

        if (!$payableId || $amountValue === '' || !is_numeric($amountValue)
            || (float) $amountValue <= 0 || (float) $amountValue > 999999999999.99
            || !$parsedPaidDate || $parsedPaidDate->format('Y-m-d') !== $paidDate
            || strlen($reference) > 100 || strlen($notes) > 1000) {
            jsonError('Choose a valid payable, payment amount, and payment date. Keep the reference under 100 characters and notes under 1,000 characters.', 422);
        }

        $paidCents = (int) round((float) $amountValue * 100);
        if ($paidCents < 1) {
            jsonError('The payment must be at least PHP 0.01.', 422);
        }

        try {
            $conn->beginTransaction();
            $payableStmt = $conn->prepare(
                "SELECT amount_due, amount_paid
                 FROM public.accounts_payable
                 WHERE payable_id = :payableId
                 FOR UPDATE"
            );
            $payableStmt->bindValue(':payableId', $payableId, PDO::PARAM_INT);
            $payableStmt->execute();
            $payable = $payableStmt->fetch(PDO::FETCH_ASSOC);
            if (!$payable) {
                throw new DomainException('This payable no longer exists. Refresh the page.');
            }

            $dueCents = (int) round((float) $payable['amount_due'] * 100);
            $alreadyPaidCents = (int) round((float) $payable['amount_paid'] * 100);
            $newPaidCents = $alreadyPaidCents + $paidCents;
            if ($newPaidCents > $dueCents) {
                throw new DomainException('The payment exceeds the remaining payable balance.');
            }
            $status = $newPaidCents === $dueCents ? 'paid' : 'partial';

            $paymentStmt = $conn->prepare(
                "INSERT INTO public.accounts_payable_payment
                    (payable_id, amount_paid, paid_date, payment_reference, payment_notes, paid_by_user_id)
                 VALUES (:payableId, :amountPaid, :paidDate, :paymentReference, :paymentNotes, :paidBy)"
            );
            $paymentStmt->bindValue(':payableId', $payableId, PDO::PARAM_INT);
            $paymentStmt->bindValue(':amountPaid', number_format($paidCents / 100, 2, '.', ''));
            $paymentStmt->bindValue(':paidDate', $paidDate);
            $paymentStmt->bindValue(':paymentReference', $reference === '' ? null : $reference, $reference === '' ? PDO::PARAM_NULL : PDO::PARAM_STR);
            $paymentStmt->bindValue(':paymentNotes', $notes === '' ? null : $notes, $notes === '' ? PDO::PARAM_NULL : PDO::PARAM_STR);
            $paymentStmt->bindValue(':paidBy', (int) $_SESSION['user_id'], PDO::PARAM_INT);
            $paymentStmt->execute();

            $updateStmt = $conn->prepare(
                "UPDATE public.accounts_payable
                 SET amount_paid = :amountPaid,
                     payable_status = :payableStatus,
                     updated_at = CURRENT_TIMESTAMP
                 WHERE payable_id = :payableId"
            );
            $updateStmt->bindValue(':amountPaid', number_format($newPaidCents / 100, 2, '.', ''));
            $updateStmt->bindValue(':payableStatus', $status);
            $updateStmt->bindValue(':payableId', $payableId, PDO::PARAM_INT);
            $updateStmt->execute();
            $conn->commit();

            return json_encode([
                'success' => true,
                'payableId' => $payableId,
                'payableStatus' => $status,
                'balanceDue' => number_format(($dueCents - $newPaidCents) / 100, 2, '.', '')
            ]);
        } catch (DomainException $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            jsonError($e->getMessage(), 409);
        } catch (Throwable $e) {
            if ($conn->inTransaction()) {
                $conn->rollBack();
            }
            throw $e;
        }
    }
}

$payables = new AccountsPayable();
$operation = requestOperation();
switch ($operation) {
    case 'getAccountsPayable':
        if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
            jsonError('Use GET to load accounts payable.', 405);
        }
        try {
            echo $payables->getPayables();
        } catch (Throwable $e) {
            error_log('JAC Homes accounts payable API error: ' . $e->getMessage());
            jsonError('Accounts payable records are temporarily unavailable.', 500);
        }
        break;
    case 'createAccountsPayable':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonError('Use POST to create a payable.', 405);
        }
        requireTrustedOrigin();
        try {
            echo $payables->createPayable(requestJson());
        } catch (Throwable $e) {
            error_log('JAC Homes payable creation API error: ' . $e->getMessage());
            jsonError('The payable could not be saved. Please try again.', 500);
        }
        break;
    case 'recordAccountsPayablePayment':
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            jsonError('Use POST to record an accounts payable payment.', 405);
        }
        requireTrustedOrigin();
        try {
            echo $payables->recordPayment(requestJson());
        } catch (Throwable $e) {
            error_log('JAC Homes payable payment API error: ' . $e->getMessage());
            jsonError('The payable payment could not be recorded. Refresh and try again.', 500);
        }
        break;
    default:
        jsonError('The requested accounts payable operation is not available.', 404);
}
