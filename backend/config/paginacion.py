from rest_framework.pagination import PageNumberPagination


class PaginacionListado(PageNumberPagination):
    """20 registros por página, con un máximo de 100 mediante `tamano`."""

    page_size = 20
    page_size_query_param = "tamano"
    max_page_size = 100
