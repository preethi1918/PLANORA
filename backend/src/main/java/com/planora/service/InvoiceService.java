package com.planora.service;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.planora.dto.billing.InvoiceResponse;
import com.planora.entity.Invoice;
import com.planora.entity.InvoiceStatus;
import com.planora.entity.Payment;
import com.planora.entity.PaymentStatus;
import com.planora.entity.User;
import com.planora.exception.BadRequestException;
import com.planora.exception.ResourceNotFoundException;
import com.planora.repository.InvoiceRepository;
import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Optional;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InvoiceService {

    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd MMM yyyy, HH:mm 'UTC'").withZone(ZoneOffset.UTC);

    private final InvoiceRepository invoiceRepository;
    private final UserService userService;

    public InvoiceService(InvoiceRepository invoiceRepository, UserService userService) {
        this.invoiceRepository = invoiceRepository;
        this.userService = userService;
    }

    @Transactional(readOnly = true)
    public List<InvoiceResponse> getMyInvoices(String email) {
        User user = userService.getByEmailOrThrow(email);
        return invoiceRepository.findByUserIdOrderByIssuedAtDesc(user.getId())
                .stream()
                .map(InvoiceResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Invoice getOwnedInvoiceOrThrow(String email, Long invoiceId) {
        if (invoiceId == null || invoiceId <= 0) {
            throw new BadRequestException("Invoice ID must be a positive number.");
        }
        User user = userService.getByEmailOrThrow(email);
        Invoice invoice = invoiceRepository.findById(invoiceId)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found with id: " + invoiceId));

        if (!invoice.getUser().getId().equals(user.getId())) {
            throw new AccessDeniedException("You do not have permission to access this invoice.");
        }
        return invoice;
    }

    @Transactional
    public Invoice createInvoiceForVerifiedPayment(Payment payment) {
        if (payment.getStatus() != PaymentStatus.SUCCESS && payment.getStatus() != PaymentStatus.CAPTURED) {
            throw new BadRequestException("Invoices can only be generated for verified successful payments.");
        }

        Optional<Invoice> existing = invoiceRepository.findByPaymentId(payment.getId());
        if (existing.isPresent()) {
            return existing.get();
        }

        Invoice invoice = new Invoice();
        invoice.setInvoiceNumber(String.format("INV-%d-%05d",
                Instant.now().atZone(ZoneOffset.UTC).getYear(),
                payment.getId()));
        invoice.setUser(payment.getUser());
        invoice.setSubscription(payment.getSubscription());
        invoice.setPayment(payment);
        invoice.setPlanName(payment.getPlan().getName());
        invoice.setBillingCycle(payment.getBillingCycle());
        invoice.setAmountInr(payment.getAmountInr());
        invoice.setTaxInr(0);
        invoice.setTotalInr(payment.getAmountInr());
        invoice.setStatus(InvoiceStatus.PAID);
        invoice.setIssuedAt(payment.getPaidAt() != null ? payment.getPaidAt() : Instant.now());
        return invoiceRepository.save(invoice);
    }

    @Transactional(readOnly = true)
    public byte[] generateInvoicePdf(String email, Long invoiceId) {
        Invoice invoice = getOwnedInvoiceOrThrow(email, invoiceId);
        return renderInvoicePdf(invoice);
    }

    private byte[] renderInvoicePdf(Invoice invoice) {
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        Document document = new Document(PageSize.A4, 42, 42, 48, 42);
        try {
            PdfWriter.getInstance(document, output);
            document.open();

            Font titleFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 20, new Color(17, 28, 51));
            Font headingFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 11, new Color(17, 28, 51));
            Font bodyFont = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(55, 65, 81));
            Font mutedFont = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(100, 116, 139));
            Font whiteHeaderFont = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);

            Paragraph brand = new Paragraph("PLANORA", titleFont);
            document.add(brand);
            Paragraph subtitle = new Paragraph("SaaS Subscription Tax & Billing Invoice", mutedFont);
            subtitle.setSpacingAfter(18f);
            document.add(subtitle);

            PdfPTable metaTable = new PdfPTable(2);
            metaTable.setWidthPercentage(100);
            metaTable.setSpacingAfter(18f);

            PdfPCell billToCell = new PdfPCell();
            billToCell.setBorderColor(new Color(226, 232, 240));
            billToCell.setPadding(10f);
            billToCell.addElement(new Paragraph("Billed To", headingFont));
            billToCell.addElement(new Paragraph(invoice.getUser().getFullName(), bodyFont));
            billToCell.addElement(new Paragraph(invoice.getUser().getEmail(), bodyFont));
            if (invoice.getUser().getCompany() != null && !invoice.getUser().getCompany().isBlank()) {
                billToCell.addElement(new Paragraph(invoice.getUser().getCompany(), bodyFont));
            }
            metaTable.addCell(billToCell);

            PdfPCell invoiceMetaCell = new PdfPCell();
            invoiceMetaCell.setBorderColor(new Color(226, 232, 240));
            invoiceMetaCell.setPadding(10f);
            invoiceMetaCell.addElement(new Paragraph("Invoice Details", headingFont));
            invoiceMetaCell.addElement(new Paragraph("Invoice No: " + invoice.getInvoiceNumber(), bodyFont));
            invoiceMetaCell.addElement(new Paragraph("Issued: " + DATE_FORMAT.format(invoice.getIssuedAt()), bodyFont));
            invoiceMetaCell.addElement(new Paragraph("Status: " + invoice.getStatus().name(), bodyFont));
            String txId = invoice.getPayment().getGatewayPaymentId() != null
                    ? invoice.getPayment().getGatewayPaymentId()
                    : invoice.getPayment().getGatewayOrderId();
            invoiceMetaCell.addElement(new Paragraph("Transaction ID: " + txId, bodyFont));
            metaTable.addCell(invoiceMetaCell);

            document.add(metaTable);

            PdfPTable itemsTable = new PdfPTable(new float[]{4f, 2f, 2f, 2f});
            itemsTable.setWidthPercentage(100);
            itemsTable.setSpacingAfter(18f);

            addHeaderCell(itemsTable, "Subscription Plan", whiteHeaderFont);
            addHeaderCell(itemsTable, "Billing Cycle", whiteHeaderFont);
            addHeaderCell(itemsTable, "Subscription ID", whiteHeaderFont);
            addHeaderCell(itemsTable, "Amount (INR)", whiteHeaderFont);

            itemsTable.addCell(new Phrase(invoice.getPlanName() + " Plan", bodyFont));
            itemsTable.addCell(new Phrase(invoice.getBillingCycle().name(), bodyFont));
            itemsTable.addCell(new Phrase("SUB-" + invoice.getSubscription().getId(), bodyFont));
            itemsTable.addCell(new Phrase("INR " + invoice.getAmountInr(), bodyFont));

            document.add(itemsTable);

            Paragraph subtotal = new Paragraph("Subtotal: INR " + invoice.getAmountInr(), bodyFont);
            subtotal.setAlignment(Element.ALIGN_RIGHT);
            document.add(subtotal);

            Paragraph tax = new Paragraph("Tax: INR " + invoice.getTaxInr(), bodyFont);
            tax.setAlignment(Element.ALIGN_RIGHT);
            document.add(tax);

            Paragraph total = new Paragraph("Total Paid: INR " + invoice.getTotalInr(), headingFont);
            total.setAlignment(Element.ALIGN_RIGHT);
            total.setSpacingBefore(6f);
            total.setSpacingAfter(20f);
            document.add(total);

            String method = invoice.getPayment().getPaymentMethod() != null
                    ? invoice.getPayment().getPaymentMethod()
                    : "Verified Gateway";
            Paragraph footer = new Paragraph(
                    "Payment Method: " + method + " (" + invoice.getPayment().getProviderMode() + ")\n"
                            + "Thank you for choosing Planora.",
                    mutedFont);
            document.add(footer);

            document.close();
            return output.toByteArray();
        } catch (DocumentException ex) {
            throw new IllegalStateException("Failed to generate invoice PDF", ex);
        }
    }

    private void addHeaderCell(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(17, 28, 51));
        cell.setPadding(8f);
        table.addCell(cell);
    }
}
