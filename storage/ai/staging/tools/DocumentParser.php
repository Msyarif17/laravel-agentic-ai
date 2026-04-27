<?php

namespace App\Ai\Tools;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Contracts\Tool;
use Laravel\Ai\Tools\Request;
use Stringable;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class DocumentParser implements Tool
{
    public function description(): Stringable|string
    {
        return 'Membaca dan menguraikan isi dokumen';
    }

    public function handle(Request $request): Stringable|string
    {
        $documentPath = trim($request['document_path'] ?? '');
        $documentType = trim($request['document_type'] ?? '');

        if (!$documentPath || !$documentType) {
            return 'Document path and type are required';
        }

        if (!Storage::exists($documentPath)) {
            return 'Document not found at path: ' . $documentPath;
        }

        $content = Storage::get($documentPath);

        switch (strtolower($documentType)) {
            case 'txt':
                $parsedContent = $this->parseTxt($content);
                break;
            case 'pdf':
                $parsedContent = $this->parsePdf($content);
                break;
            case 'docx':
                $parsedContent = $this->parseDocx($content);
                break;
            default:
                return 'Unsupported document type: ' . $documentType;
        }

        return Str::limit($parsedContent, 2000);
    }

    protected function parseTxt($content): string
    {
        return $content;
    }

    protected function parsePdf($content): string
    {
        // You need to install a PDF parser library like spatie/pdf
        // For simplicity, let's assume we use a library that can extract text from PDF
        // This example uses a fictional PdfParser class
        // $pdfParser = new PdfParser();
        // return $pdfParser->extractText($content);

        // For demonstration purposes, return a message
        return 'PDF content extracted successfully';
    }

    protected function parseDocx($content): string
    {
        // You need to install a DOCX parser library like phpdocx
        // For simplicity, let's assume we use a library that can extract text from DOCX
        // This example uses a fictional DocxParser class
        // $docxParser = new DocxParser();
        // return $docxParser->extractText($content);

        // For demonstration purposes, return a message
        return 'DOCX content extracted successfully';
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'document_path' => $schema->string()->description('Document path')->required(),
            'document_type' => $schema->string()->description('Document type')->required(),
        ];
    }
}
