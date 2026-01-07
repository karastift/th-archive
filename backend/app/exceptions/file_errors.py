class UnsupportedFormatException(Exception):
    
    def __init__(self, file_name):

        self.message = f"File '{file_name}' is in a format that is not supported or has not extension."
        
        super().__init__(self.message)

class ObjectNotFoundException(Exception):
    
    def __init__(self, bucket, key):

        self.message = f"Object '{key}' could not be found in bucket '{bucket}'."
        
        super().__init__(self.message)