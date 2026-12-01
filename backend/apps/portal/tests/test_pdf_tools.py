from io import BytesIO

from django.core.files.uploadedfile import SimpleUploadedFile
from pypdf import PdfReader, PdfWriter
from rest_framework.test import APITestCase


class PdfToolsTests(APITestCase):
    def document(self, widths):
        writer = PdfWriter()
        for width in widths:
            writer.add_blank_page(width, 200)
        output = BytesIO()
        writer.write(output)
        return SimpleUploadedFile("fixture.pdf", output.getvalue(), "application/pdf")

    def export(self, operation, files, **options):
        return self.client.post(f"/api/v1/portal/utilities/pdf-{operation}/",
                                {"files": files, **options}, format="multipart")

    def test_extract_merge_rotate(self):
        for operation, inputs, options, widths, rotation in [
            ("split", [[100, 110, 120]], {"pages": "3,1-2"}, [120, 100, 110], 0),
            ("merge", [[130], [150, 160]], {}, [130, 150, 160], 0),
            ("rotate", [[100]], {"angle": 90}, [100], 90),
        ]:
            with self.subTest(operation=operation):
                response = self.export(operation, [self.document(p) for p in inputs], **options)
                self.assertEqual(response.status_code, 200)
                pages = PdfReader(BytesIO(response.content)).pages
                self.assertEqual([page.mediabox.width for page in pages], widths)
                self.assertEqual(pages[0].rotation, rotation)

    def test_invalid_inputs(self):
        for operation, options in [("merge", {}), ("split", {"pages": "2-5"}), ("rotate", {"angle": 5})]:
            self.assertEqual(self.export(operation, [self.document([100])], **options).status_code, 400)
